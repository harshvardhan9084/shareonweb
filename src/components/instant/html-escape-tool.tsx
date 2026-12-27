'use client'

// HTML Escape — escapes or unescapes HTML entities so code displays safely.
// All transformation happens locally in the browser via text replacement,
// so nothing is ever transmitted off the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { direction: 'escape' }

const ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}

const UNESCAPE_MAP: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'"
}

function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch])
}

function unescapeHtml(input: string): string {
  return input.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (match) => UNESCAPE_MAP[match] ?? match)
}

export function HtmlEscapeTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('html-escape', DEFAULTS)

  const run = useCallback(() => {
    if (!value) {
      toast.error('Paste some HTML or text first.')
      return
    }
    const output = settings.direction === 'escape' ? escapeHtml(value) : unescapeHtml(value)
    setResult(output)
  }, [value, settings.direction])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="html-escape-input">Input</Label>
        <Textarea
          id="html-escape-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste HTML or entity-encoded text here…"
          className="min-h-32"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="html-escape-direction">Direction</Label>
        <Select value={settings.direction} onValueChange={(v) => set({ direction: v })}>
          <SelectTrigger id="html-escape-direction" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Choose direction" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="escape">Escape</SelectItem>
            <SelectItem value="unescape">Unescape</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        {settings.direction === 'escape' ? 'Escape HTML' : 'Unescape HTML'}
      </Button>

      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex items-start gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm leading-relaxed">
              {result}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 shrink-0"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
