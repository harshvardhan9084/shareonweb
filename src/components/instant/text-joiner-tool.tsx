'use client'

// Text Joiner — join lines of text with a delimiter (comma, space, pipe, or custom).
// Everything runs on-device with plain browser APIs; no data leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { delimiter: 'comma', customDelimiter: '' }

const PRESETS = [
  { value: 'comma', label: 'Comma', sep: ', ' },
  { value: 'space', label: 'Space', sep: ' ' },
  { value: 'pipe', label: 'Pipe', sep: ' | ' },
]

export function TextJoinerTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('text-joiner', DEFAULTS)

  const delimiter = useMemo(() => {
    if (settings.delimiter === 'custom') return settings.customDelimiter
    const preset = PRESETS.find(p => p.value === settings.delimiter)
    return preset ? preset.sep : ', '
  }, [settings.delimiter, settings.customDelimiter])

  const result = useMemo(() => {
    return text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join(delimiter)
  }, [text, delimiter])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy — add some lines first.')
      return
    }
    await copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — add some lines first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain' })
    downloadBlob(blob, 'joined-text.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="text-input">Your lines</Label>
        <textarea
          id="text-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste lines here…"
          rows={6}
          className="min-h-32 w-full rounded-md border border-border bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="delimiter-select">Delimiter</Label>
          <Select value={settings.delimiter} onValueChange={(v) => set({ delimiter: v })}>
            <SelectTrigger id="delimiter-select" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map(p => (
                <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
              ))}
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {settings.delimiter === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="custom-delimiter">Custom separator</Label>
            <Input
              id="custom-delimiter"
              value={settings.customDelimiter}
              onChange={(e) => set({ customDelimiter: e.target.value })}
              placeholder="e.g. ; or ---"
              className="min-h-11"
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="result-output">Joined result</Label>
          <TwoStepClear
            question="Clear input and custom separator?"
            onErase={() => { setText(''); set({ customDelimiter: '' }); }}
          />
        </div>
        <div id="result-output" className="min-h-16 w-full rounded-md border border-border bg-background p-3 text-sm break-all whitespace-pre-wrap">
          {result || <span className="text-muted-foreground">Your joined text will appear here…</span>}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1" disabled={!result}>
          Copy
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1" disabled={!result}>
          Download
        </Button>
      </div>
    </div>
  )
}