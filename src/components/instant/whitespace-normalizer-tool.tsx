'use client'

// Whitespace Normalizer — rewrites tabs, regular spaces, and Unicode spaces
// into one consistent form. All processing happens in this tab via plain
// string operations; nothing is sent to any server.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, copyWithFeedback, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'tabs-to-spaces', collapse: false, trim: true }

const UNICODE_SPACES = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g

function normalizeWhitespace(text: string, mode: string, collapse: boolean, trim: boolean): string {
  let out = text.replace(UNICODE_SPACES, ' ')

  if (mode === 'tabs-to-spaces') {
    out = out.replace(/\t/g, '  ')
  } else if (mode === 'spaces-to-tabs') {
    out = out.replace(/ {2}/g, '\t')
  } else if (mode === 'tabs-to-space') {
    out = out.replace(/\t/g, ' ')
  } else if (mode === 'spaces-to-tab') {
    out = out.replace(/ /g, '\t')
  } else if (mode === 'collapse-all') {
    out = out.replace(/[ \t]+/g, ' ')
  } else if (mode === 'single-line') {
    out = out.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, ' ')
  }

  if (collapse && mode !== 'collapse-all' && mode !== 'single-line') {
    out = out.replace(/[ \t]+/g, ' ')
  }

  if (trim) {
    out = out.trim()
  }

  return out
}

export function WhitespaceNormalizerTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('whitespace-normalizer', DEFAULTS)

  const result = useMemo(
    () => normalizeWhitespace(value, settings.mode, settings.collapse, settings.trim),
    [value, settings.mode, settings.collapse, settings.trim]
  )

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy yet — type something first.')
      return
    }
    await copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet — type something first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'normalized-whitespace.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="ws-input">Your text</Label>
        <Textarea
          id="ws-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste text with tabs, mixed spaces, or Unicode spaces here…"
          className="min-h-32"
          rows={6}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ws-mode">Normalization mode</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
            <SelectTrigger id="ws-mode" className="min-h-11 w-full">
              <SelectValue placeholder="Choose a mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="tabs-to-spaces">Tabs → 2 spaces</SelectItem>
              <SelectItem value="spaces-to-tabs">2 spaces → tabs</SelectItem>
              <SelectItem value="tabs-to-space">Tabs → 1 space</SelectItem>
              <SelectItem value="spaces-to-tab">Spaces → tabs</SelectItem>
              <SelectItem value="collapse-all">Collapse all whitespace</SelectItem>
              <SelectItem value="single-line">Collapse into one line</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={settings.collapse}
              onChange={(e) => set({ collapse: e.target.checked })}
              className="size-4"
            />
            Collapse repeated spaces
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={settings.trim}
              onChange={(e) => set({ trim: e.target.checked })}
              className="size-4"
            />
            Trim edges
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">
          Copy result
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">
          Download .txt
        </Button>
        <TwoStepClear
          question="Clear all text?"
          onErase={() => { setValue(''); toast.success('Cleared.') }}
        />
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Normalized output ({formatBytes(new Blob([result]).size)})</Label>
          </div>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm whitespace-pre-wrap break-words">
            {result}
          </pre>
        </div>
      )}
    </div>
  )
}
