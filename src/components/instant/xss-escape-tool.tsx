'use client'

// XSS Escaper — escapes untrusted text for HTML, attribute, and JS contexts.
// All escaping happens locally with plain string operations; nothing leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type EscapeMode = 'html' | 'attribute' | 'js'

const MODE_LABELS: Record<EscapeMode, string> = {
  html: 'HTML',
  attribute: 'Attribute',
  js: 'JavaScript',
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeAttribute(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeJs(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
    .replace(/\b/g, '\\b')
    .replace(/\f/g, '\\f')
    .replace(/\v/g, '\\v')
    .replace(/\0/g, '\\0')
}

function escapeText(input: string, mode: EscapeMode): string {
  switch (mode) {
    case 'html':
      return escapeHtml(input)
    case 'attribute':
      return escapeAttribute(input)
    case 'js':
      return escapeJs(input)
  }
}

export function XssEscapeTool() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<EscapeMode>('html')
  const settings = useToolSettings<EscapeMode>('xss-escape-settings-v1', { mode: 'html' })

  const result = useMemo(() => escapeText(input, mode), [input, mode])

  const handleModeChange = useCallback(
    (value: string) => {
      const next = value as EscapeMode
      setMode(next)
      setSettings({ mode: next })
    },
    [settings],
  )

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const filename = safeFilename(`xss-escaped-${mode}.txt`)
    downloadBlob(new Blob([result], { type: 'text/plain;charset=utf-8' }), filename)
  }, [result, mode])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="xss-input">Untrusted text</Label>
        <Textarea
          id="xss-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste text that may contain special characters…"
          className="min-h-32 min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="xss-mode">Escape context</Label>
        <Select value={mode} onValueChange={handleModeChange}>
          <SelectTrigger id="xss-mode" className="min-h-11 w-full sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(MODE_LABELS) as EscapeMode[]).map((m) => (
              <SelectItem key={m} value={m}>
                {MODE_LABELS[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="xss-result">Escaped result</Label>
        <Textarea
          id="xss-result"
          readOnly
          value={result}
          placeholder="Escaped output appears here…"
          className="min-h-32 min-h-11 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={() => copyWithFeedback(result)}
          disabled={!result}
          className="min-h-11"
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button
          variant="outline"
          onClick={handleDownload}
          disabled={!result}
          className="min-h-11"
        >
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <TwoStepClear
          onClear={() => {
            setInput('')
            toast.success('Input cleared.')
          }}
          confirmLabel="Clear?"
          label="Clear input"
        />
      </div>
    </div>
  )
}
