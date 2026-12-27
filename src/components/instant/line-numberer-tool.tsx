'use client'

// Line Numberer — add or remove line numbers with custom formats and padding.
// Everything runs on this device; no text ever leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  format: 'colon',
  padding: 'none',
  suffix: '',
  stripMode: false,
}

export function LineNumbererTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('line-numberer', DEFAULTS)

  const formatLabel = useMemo(() => {
    switch (settings.format) {
      case 'plain': return ''
      case 'colon': return ': '
      case 'period': return '. '
      case 'custom': return settings.suffix
      default: return ''
    }
  }, [settings.format, settings.suffix])

  const padNumber = useCallback((n: number) => {
    const width = settings.padding === 'none' ? 0 : settings.padding === '2' ? 2 : settings.padding === '3' ? 3 : 4
    return width === 0 ? String(n) : String(n).padStart(width, '0')
  }, [settings.padding])

  const applyNumbers = useCallback((input: string) => {
    return input
      .split('\n')
      .map((line, i) => `${padNumber(i + 1)}${formatLabel}${line}`)
      .join('\n')
  }, [formatLabel, padNumber])

  const stripNumbers = useCallback((input: string) => {
    return input
      .split('\n')
      .map((line) => line.replace(/^\s*\d+(?:[.:)\s]+|\s+)/, ''))
      .join('\n')
  }, [])

  const result = useMemo(() => {
    if (!text) return ''
    return settings.stripMode ? stripNumbers(text) : applyNumbers(text)
  }, [text, settings.stripMode, applyNumbers, stripNumbers])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Type or paste some text first.')
      return
    }
    if (!result.trim()) {
      toast.error('The result is empty.')
      return
    }
    toast.success(settings.stripMode ? 'Line numbers removed.' : 'Line numbers added.')
  }, [text, result, settings.stripMode])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    await copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'numbered-lines.txt')
    toast.success('Download started.')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="line-input">Your text</Label>
        <Textarea
          id="line-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type text here, one line per row…"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="format-select">Format</Label>
          <Select
            value={settings.format}
            onValueChange={(v) => set({ format: v })}
          >
            <SelectTrigger id="format-select" className="min-h-11 w-full">
              <SelectValue placeholder="Choose format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="colon">Colon</SelectItem>
              <SelectItem value="period">Period</SelectItem>
              <SelectItem value="plain">Plain</SelectItem>
              <SelectItem value="custom">Custom suffix</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="padding-select">Padding</Label>
          <Select
            value={settings.padding}
            onValueChange={(v) => set({ padding: v })}
          >
            <SelectTrigger id="padding-select" className="min-h-11 w-full">
              <SelectValue placeholder="Choose padding" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              <SelectItem value="2">2-digit</SelectItem>
              <SelectItem value="3">3-digit</SelectItem>
              <SelectItem value="4">4-digit</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.format === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="suffix-input">Custom suffix</Label>
            <Input
              id="suffix-input"
              value={settings.suffix}
              onChange={(e) => set({ suffix: e.target.value })}
              placeholder="e.g. ) "
              className="min-h-11"
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} className="min-h-11">
          {settings.stripMode ? 'Strip numbers' : 'Add numbers'}
        </Button>
        <Button variant="outline" className="min-h-11" onClick={() => set({ stripMode: !settings.stripMode })}>
          {settings.stripMode ? 'Switch to adding' : 'Switch to stripping'}
        </Button>
        <TwoStepClear
          question="Clear input and reset?"
          onErase={() => {
            setText('')
            set({ stripMode: false })
          }}
        />
      </div>

      {result && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="max-h-60 overflow-auto rounded-md border bg-background p-3">
            <pre className="whitespace-pre-wrap break-words font-mono text-sm">{result}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}