'use client'

// JSON Escape — escape any string for safe embedding inside JSON.
// All processing happens in this tab with plain browser APIs; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { formatUnicode: true }

function escapeJson(str: string, formatUnicode: boolean): string {
  let out = ''
  for (let i = 0; i < str.length; i++) {
    const ch = str[i]
    switch (ch) {
      case '"': out += '\\"'; break
      case '\\': out += '\\\\'; break
      case '\b': out += '\\b'; break
      case '\f': out += '\\f'; break
      case '\n': out += '\\n'; break
      case '\r': out += '\\r'; break
      case '\t': out += '\\t'; break
      default:
        const code = ch.codePointAt(0)!
        if (code < 0x20 || (formatUnicode && code > 0x7e)) {
          out += '\\u' + code.toString(16).padStart(4, '0')
        } else {
          out += ch
        }
    }
  }
  return out
}

export function JsonEscapeTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('json-escape', DEFAULTS)

  const update = useCallback((text: string) => {
    setValue(text)
    setResult(escapeJson(text, settings.formatUnicode))
  }, [settings.formatUnicode])

  const handleErase = useCallback(() => {
    setValue('')
    setResult('')
  }, [])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'escaped-json.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="json-input">String to escape</Label>
        <Textarea
          id="json-input"
          value={value}
          onChange={(e) => update(e.target.value)}
          placeholder="Paste or type a string here…"
          className="min-h-32 font-mono"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => update(value)} className="min-h-11">
          Escape
        </Button>
        <TwoStepClear
          question="Clear all input and output?"
          onErase={handleErase}
        />
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="json-output">Escaped result</Label>
          <div className="flex items-start gap-2">
            <code
              id="json-output"
              className="flex-1 break-all rounded-md border bg-background p-3 text-sm font-mono"
            >
              {result}
            </code>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
              >
                Copy
              </Button>
              <Button
                variant="outline"
                className="min-h-11"
                onClick={handleDownload}
              >
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
