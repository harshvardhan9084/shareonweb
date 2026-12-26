'use client'

// HTML Escape — escapes or unescapes HTML entities so code displays safely.
// Everything happens in the browser with plain string operations; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

const UNESCAPE_MAP: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
  '&#x2F;': '/',
  '&#x2f;': '/',
  '&apos;': "'",
}

function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch] ?? ch)
}

function unescapeHtml(input: string): string {
  let result = input
  for (const [entity, char] of Object.entries(UNESCAPE_MAP)) {
    result = result.split(entity).join(char)
  }
  // Also handle numeric entities like &#123; (decimal) and &#x1F; (hex)
  result = result.replace(/&#(\d+);/g, (_, code) => {
    const n = parseInt(code, 10)
    return Number.isNaN(n) ? _ : String.fromCodePoint(n)
  })
  result = result.replace(/&#x([0-9a-fA-F]+);/g, (_, code) => {
    const n = parseInt(code, 16)
    return Number.isNaN(n) ? _ : String.fromCodePoint(n)
  })
  return result
}

export function HtmlEscapeTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'escape' | 'unescape'>('escape')
  const settings = useToolSettings('sow-html-escape-settings-v1', { mode: 'escape' as 'escape' | 'unescape' })

  const output = useMemo(() => {
    if (!input) return ''
    return mode === 'escape' ? escapeHtml(input) : unescapeHtml(input)
  }, [input, mode])

  const handleModeToggle = useCallback(() => {
    setMode((prev) => {
      const next = prev === 'escape' ? 'unescape' : 'escape'
      settings.mode = next
      return next
    })
  }, [settings])

  const handleCopy = useCallback(() => {
    if (!output) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(output)
  }, [output])

  const handleDownload = useCallback(() => {
    if (!output) {
      toast.error('Nothing to download yet.')
      return
    }
    const ext = mode === 'escape' ? 'escaped' : 'unescaped'
    downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), safeFilename(`html-${ext}.txt`))
  }, [output, mode])

  const handleClear = useCallback(() => {
    setInput('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="html-input">HTML text</Label>
        <Textarea
          id="html-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste HTML or code here…"
          rows={6}
          className="min-h-32 resize-y"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          onClick={handleModeToggle}
          aria-label={`Switch to ${mode === 'escape' ? 'unescape' : 'escape'} mode`}
        >
          <ArrowRightLeft className="mr-2 h-4 w-4" />
          {mode === 'escape' ? 'Escape' : 'Unescape'}
        </Button>
        <Button variant="ghost" className="min-h-11" onClick={handleClear} aria-label="Clear input">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      <div className="space-y-2">
        <Label htmlFor="html-output">Result</Label>
        <div className="relative">
          <Textarea
            id="html-output"
            readOnly
            value={output}
            placeholder="Output appears here…"
            rows={6}
            className="min-h-32 resize-y pr-20"
          />
          {output && (
            <div className="absolute right-2 top-2 flex flex-col gap-1">
              <Button size="icon" variant="outline" className="h-9 w-9" onClick={handleCopy} aria-label="Copy result">
                <Copy className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="outline" className="h-9 w-9" onClick={handleDownload} aria-label="Download result">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
      {output && (
        <div className="flex items-center gap-2 rounded-md border border-border bg-muted/50 p-2">
          <Check className="h-4 w-4 text-green-600" />
          <span className="text-xs text-muted-foreground">
            {mode === 'escape' ? 'Escaped' : 'Unescaped'} — {output.length} characters
          </span>
        </div>
      )}
    </div>
  )
}
