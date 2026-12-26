'use client'

// Markdown Preview — renders markdown to styled HTML locally in the browser,
// then lets the user copy or download the generated HTML. All parsing and
// rendering happens on-device via plain DOM APIs; no network requests are made.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Tokens {
  type: string
  content?: string
  lang?: string
  items?: Tokens[]
  ordered?: boolean
  href?: string
  alt?: string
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
  let out = escapeHtml(text)
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/\*(.+?)\*/g, '<em>$1</em>')
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>')
  out = out.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
  return out
}

function parseMarkdown(md: string): Tokens[] {
  const lines = md.split(/\r?\n/)
  const tokens: Tokens[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line.trim() === '') {
      i++
      continue
    }

    const heading = line.match(/^(#{1,6})\s+(.*)/)
    if (heading) {
      const level = heading[1].length
      tokens.push({ type: 'h' + level, content: inline(heading[2]) })
      i++
      continue
    }

    const fence = line.match(/^```(\w*)\s*$/)
    if (fence) {
      const lang = fence[1]
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].match(/^```\s*$/)) {
        codeLines.push(lines[i])
        i++
      }
      i++ // skip closing fence
      tokens.push({ type: 'code', content: escapeHtml(codeLines.join('\n')), lang })
      continue
    }

    const hr = line.match(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/)
    if (hr) {
      tokens.push({ type: 'hr' })
      i++
      continue
    }

    const quote = line.match(/^>\s?(.*)/)
    if (quote) {
      const quoteLines: string[] = []
      while (i < lines.length) {
        const q = lines[i].match(/^>\s?(.*)/)
        if (!q) break
        quoteLines.push(q[1])
        i++
      }
      tokens.push({ type: 'blockquote', content: inline(quoteLines.join(' ')) })
      continue
    }

    const ul = line.match(/^\s*[-*+]\s+(.*)/)
    if (ul) {
      const items: Tokens[] = []
      while (i < lines.length) {
        const m = lines[i].match(/^\s*[-*+]\s+(.*)/)
        if (!m) break
        items.push({ type: 'li', content: inline(m[1]) })
        i++
      }
      tokens.push({ type: 'ul', items })
      continue
    }

    const ol = line.match(/^\s*\d+\.\s+(.*)/)
    if (ol) {
      const items: Tokens[] = []
      while (i < lines.length) {
        const m = lines[i].match(/^\s*\d+\.\s+(.*)/)
        if (!m) break
        items.push({ type: 'li', content: inline(m[1]) })
        i++
      }
      tokens.push({ type: 'ol', items })
      continue
    }

    const paraLines: string[] = [line]
    i++
    while (i < lines.length && lines[i].trim() !== '' && !lines[i].match(/^(#{1,6}|```|>|\s*[-*+]|\s*\d+\.)/)) {
      paraLines.push(lines[i])
      i++
    }
    tokens.push({ type: 'p', content: inline(paraLines.join(' ')) })
  }

  return tokens
}

function renderTokens(tokens: Tokens[]): string {
  return tokens.map((t) => {
    switch (t.type) {
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6':
        return `<${t.type}>${t.content}</${t.type}>`
      case 'p':
        return `<p>${t.content}</p>`
      case 'hr':
        return '<hr/>'
      case 'blockquote':
        return `<blockquote>${t.content}</blockquote>`
      case 'ul':
        return `<ul>${t.items?.map((it) => `<li>${it.content}</li>`).join('')}</ul>`
      case 'ol':
        return `<ol>${t.items?.map((it) => `<li>${it.content}</li>`).join('')}</ol>`
      case 'code':
        return `<pre><code${t.lang ? ` class="language-${t.lang}"` : ''}>${t.content}</code></pre>`
      default:
        return ''
    }
  }).join('\n')
}

const defaultMarkdown = `# Hello, Markdown!

This is **bold** and *italic* text with [a link](https://example.com).

## Features

- Live preview as you type
- Copy or download HTML
- Runs entirely on this device

> A blockquote for good measure.

\`\`\`ts
const greeting = 'Hello world!';
\`\`\`
`

export function MarkdownPreviewTool() {
  const [value, setValue] = useState(defaultMarkdown)
  const settings = useToolSettings('markdown-preview-settings-v1', {})

  const html = useMemo(() => {
    if (!value.trim()) return ''
    const tokens = parseMarkdown(value)
    const body = renderTokens(tokens)
    return `<style>body{font-family:system-ui,sans-serif;line-height:1.6;max-width:720px;margin:0 auto;padding:16px;color:#1a1a1a}pre{background:#f4f4f5;padding:12px;border-radius:8px;overflow-x:auto}code{background:#f4f4f5;padding:2px 4px;border-radius:4px}blockquote{border-left:4px solid #d4d4d8;margin:16px 0;padding:8px 16px;color:#52525b}a{color:#2563eb}hr{border:none;border-top:1px solid #e4e4e7;margin:24px 0}</style>${body}`
  }, [value])

  const handleCopy = useCallback(() => {
    if (!html) {
      toast.error('Nothing to copy — enter some markdown first.')
      return
    }
    copyWithFeedback(html)
  }, [html])

  const handleDownload = useCallback(() => {
    if (!html) {
      toast.error('Nothing to download — enter some markdown first.')
      return
    }
    const blob = new Blob([html], { type: 'text/html' })
    downloadBlob(blob, safeFilename('markdown-preview.html'))
  }, [html])

  const handleClear = useCallback(() => {
    setValue('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="md-input">Markdown</Label>
          <Textarea
            id="md-input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Type markdown here…"
            className="min-h-64 font-mono text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleClear}
              disabled={!value}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Clear
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={handleCopy}
              disabled={!html}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy HTML
            </Button>
            <Button
              size="sm"
              className="min-h-11"
              onClick={handleDownload}
              disabled={!html}
            >
              <Download className="mr-2 h-4 w-4" />
              Download HTML
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label>Preview</Label>
          <div
            className="min-h-64 overflow-auto rounded-md border border-border bg-background p-4 text-sm"
            dangerouslySetInnerHTML={{ __html: html || '<p className="text-muted-foreground">Preview will appear here.</p>' }}
          />
        </div>
      </div>
    </div>
  )
}
