'use client'

// Text Cleaner — fixes common problems in pasted text: broken line breaks,
// extra spaces, typographic quotes/dashes, and invisible Unicode junk.
// All processing happens on-device with plain string operations.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  fixBreaks: true,
  fixSpaces: true,
  fixQuotes: true,
  fixDashes: true,
  stripInvisible: true,
}

function cleanText(text: string, s: typeof DEFAULTS): string {
  let out = text

  if (s.stripInvisible) {
    // Remove zero-width characters, soft hyphens, bidi marks, and control chars
    out = out.replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF\u00AD\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
  }

  if (s.fixQuotes) {
    out = out
      .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
      .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
  }

  if (s.fixDashes) {
    out = out
      .replace(/[\u2013\u2014\u2015]/g, '-')
      .replace(/[\u2212]/g, '-')
  }

  if (s.fixSpaces) {
    out = out
      .replace(/[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
      .replace(/ +/g, ' ')
  }

  if (s.fixBreaks) {
    out = out
      .replace(/\r\n|\r/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
  }

  return out.trim()
}

export function TextCleanerTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('text-cleaner', DEFAULTS)

  const result = useMemo(() => cleanText(input, settings), [input, settings])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy — paste some text first.')
      return
    }
    await copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — paste some text first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'cleaned-text.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="cleaner-input">Paste messy text</Label>
        <Textarea
          id="cleaner-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste text with broken lines, extra spaces, smart quotes, or invisible junk…"
          className="min-h-44"
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.fixBreaks}
            onChange={(e) => set({ fixBreaks: e.target.checked })}
            className="h-4 w-4"
          />
          Fix line breaks
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.fixSpaces}
            onChange={(e) => set({ fixSpaces: e.target.checked })}
            className="h-4 w-4"
          />
          Collapse extra spaces
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.fixQuotes}
            onChange={(e) => set({ fixQuotes: e.target.checked })}
            className="h-4 w-4"
          />
          Straighten curly quotes
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.fixDashes}
            onChange={(e) => set({ fixDashes: e.target.checked })}
            className="h-4 w-4"
          />
          Normalize dashes
        </label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={settings.stripInvisible}
            onChange={(e) => set({ stripInvisible: e.target.checked })}
            className="h-4 w-4"
          />
          Remove invisible characters
        </label>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="cleaner-output">Cleaned result</Label>
          <span className="text-xs text-muted-foreground">{result.length} characters</span>
        </div>
        <Textarea
          id="cleaner-output"
          value={result}
          readOnly
          className="min-h-44"
          placeholder="Cleaned text appears here automatically…"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">Copy</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">Download .txt</Button>
        <TwoStepClear
          question="Clear input text?"
          onErase={() => setInput('')}
          trigger="Clear"
        />
      </div>
    </div>
  )
}