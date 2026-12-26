'use client'

// XSS Escaper — Escape untrusted text for safe HTML, attribute, and JavaScript
// contexts. All escaping is done locally with plain string replacement, mirroring
// standard OWASP and lodash rules. Nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { context: 'html' }

const CONTEXT_LABELS: Record<string, string> = {
  html: 'HTML body',
  attribute: 'HTML attribute',
  js: 'JavaScript string',
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeAttribute(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/`/g, '&#96;')
}

function escapeJs(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
    .replace(/</g, '\\x3C')
    .replace(/>/g, '\\x3E')
    .replace(/&/g, '\\x26')
}

const ESCAPE_FNS: Record<string, (text: string) => string> = {
  html: escapeHtml,
  attribute: escapeAttribute,
  js: escapeJs,
}

export function XssEscapeTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('xss-escape', DEFAULTS)

  const result = useMemo(() => {
    if (!input) return ''
    const fn = ESCAPE_FNS[settings.context] ?? escapeHtml
    return fn(input)
  }, [input, settings.context])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy yet — enter some text first.')
      return
    }
    const ok = await copyWithFeedback(result)
    if (!ok) toast.error('Copy failed — please try again.')
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet — enter some text first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `xss-escaped-${settings.context}.txt`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('Downloaded escaped output.')
  }, [result, settings.context])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="xss-input">Untrusted text</Label>
        <Textarea
          id="xss-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste text that might contain <script> or other dangerous characters..."
          className="min-h-32"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="xss-context">Context</Label>
        <Select value={settings.context} onValueChange={(v) => set({ context: v })}>
          <SelectTrigger id="xss-context" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose context" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(CONTEXT_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="xss-result">Escaped output</Label>
        <Textarea
          id="xss-result"
          value={result}
          readOnly
          placeholder="Escaped text will appear here."
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={handleCopy} variant="outline" className="min-h-11">
          Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">
          Download
        </Button>
        {result && (
          <DownloadAllButton
            files={[{ name: `xss-escaped-${settings.context}.txt`, blob: new Blob([result], { type: 'text/plain;charset=utf-8' }) }]}
            archiveName="xss-escaped-batch.zip"
          />
        )}
      </div>
    </div>
  )
}
