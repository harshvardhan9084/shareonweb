'use client'

// HTML Minifier — strips comments and collapses redundant whitespace while
// preserving content inside <pre>, <textarea>, and <script> tags.
// All processing happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function minifyHtml(html: string): string {
  // Remove comments (but preserve conditional comments like <!--[if IE]>)
  let out = html.replace(/<!--(?!\[if)[\s\S]*?-->/g, '')

  // Collapse whitespace between tags, but keep a single space where needed
  out = out.replace(/\s+</g, '<').replace(/>\s+/g, '>')

  // Preserve content inside <pre>, <textarea>, and <script> tags
  out = out.replace(/(<pre[^>]*>)([\s\S]*?)(<\/pre>)/gi, (_, open, inner, close) => {
    return open + inner.replace(/^\s+|\s+$/g, '') + close
  })
  out = out.replace(/(<textarea[^>]*>)([\s\S]*?)(<\/textarea>)/gi, (_, open, inner, close) => {
    return open + inner.replace(/^\s+|\s+$/g, '') + close
  })
  out = out.replace(/(<script[^>]*>)([\s\S]*?)(<\/script>)/gi, (_, open, inner, close) => {
    return open + inner + close
  })

  return out.trim()
}

export function HtmlMinifierTool() {
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('html-minifier', { removeComments: true })

  const result = useMemo(() => {
    if (!input.trim()) return ''
    let out = input
    if (settings.removeComments) {
      out = minifyHtml(out)
    } else {
      out = out.replace(/\s+</g, '<').replace(/>\s+/g, '>').trim()
    }
    return out
  }, [input, settings.removeComments])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet — paste some HTML first.')
      return
    }
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — paste some HTML first.')
      return
    }
    const blob = new Blob([result], { type: 'text/html;charset=utf-8' })
    downloadBlob(blob, safeFilename('minified.html'))
  }, [result])

  const handleClear = useCallback(() => {
    setInput('')
  }, [])

  const originalBytes = useMemo(() => new TextEncoder().encode(input).length, [input])
  const minifiedBytes = useMemo(() => new TextEncoder().encode(result).length, [result])
  const savedPercent = useMemo(() => {
    if (!originalBytes) return 0
    return Math.round(((originalBytes - minifiedBytes) / originalBytes) * 100)
  }, [originalBytes, minifiedBytes])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your HTML never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="html-input">HTML input</Label>
        <Textarea
          id="html-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="<div>  <!-- comment -->  <p>Hello</p>  </div>"
          className="min-h-40 font-mono text-sm"
          aria-label="HTML input"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={handleCopy} className="min-h-11" disabled={!result}>
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          {copied ? 'Copied' : 'Copy result'}
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11" disabled={!result}>
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <Button onClick={handleClear} variant="ghost" className="min-h-11" disabled={!input}>
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Minified output</Label>
            {originalBytes > 0 && (
              <span className="text-xs text-muted-foreground">
                {originalBytes} → {minifiedBytes} bytes ({savedPercent}% smaller)
              </span>
            )}
          </div>
          <pre className="max-h-72 overflow-auto rounded-md border bg-background p-3 text-sm font-mono whitespace-pre-wrap break-all">
            {result}
          </pre>
        </div>
      )}
    </div>
  )
}