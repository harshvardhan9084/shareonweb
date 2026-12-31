'use client'

// Text Repeater — repeats a line or block N times with optional numbering.
// All logic runs in the browser; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  count: 5,
  separator: 'newline',
  numbering: 'none',
  prefix: '',
  suffix: '',
}

const MAX_COUNT = 10000

export function TextRepeatTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('text-repeat', DEFAULTS)

  const count = Math.max(0, Math.min(MAX_COUNT, Number(settings.count) || 0))

  const separatorChar = useMemo(() => {
    if (settings.separator === 'space') return ' '
    if (settings.separator === 'comma') return ', '
    if (settings.separator === 'semicolon') return '; '
    return '\n'
  }, [settings.separator])

  const result = useMemo(() => {
    if (!text || count === 0) return ''
    const parts: string[] = []
    for (let i = 0; i < count; i++) {
      let line = text
      if (settings.numbering === 'number') {
        line = `${settings.prefix}${i + 1}${settings.suffix}${line}`
      } else if (settings.numbering === 'zero') {
        line = `${settings.prefix}${i}${settings.suffix}${line}`
      } else if (settings.numbering === 'letter') {
        const letter = String.fromCharCode(97 + (i % 26))
        line = `${settings.prefix}${letter}${settings.suffix}${line}`
      }
      parts.push(line)
    }
    return parts.join(separatorChar)
  }, [text, count, settings.numbering, settings.prefix, settings.suffix, separatorChar])

  const handleRun = useCallback(() => {
    if (!text.trim()) {
      toast.error('Enter some text to repeat first.')
      return
    }
    if (count === 0) {
      toast.error('Repeat count must be at least 1.')
      return
    }
    if (count > MAX_COUNT) {
      toast.error(`Maximum repeat count is ${MAX_COUNT.toLocaleString()}.`)
      return
    }
    toast.success(`Generated ${count.toLocaleString()} repetitions.`)
  }, [text, count])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return []
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    return [{ name: 'repeated-text.txt', blob }]
  }, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything stays in this tab — your text never leaves your device." />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="text-input">Text to repeat</Label>
          <TwoStepClear question="Clear the text?" onErase={() => setText('')} />
        </div>
        <Textarea
          id="text-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste a line or block…"
          className="min-h-24"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="repeat-count">Repeat count</Label>
          <Input
            id="repeat-count"
            type="number"
            min={1}
            max={MAX_COUNT}
            value={settings.count}
            onChange={(e) => set({ count: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="separator-select">Separator</Label>
          <Select value={settings.separator} onValueChange={(v) => set({ separator: v })}>
            <SelectTrigger id="separator-select" className="min-h-11 w-full">
              <span>{settings.separator === 'newline' ? 'New line' : settings.separator === 'space' ? 'Space' : settings.separator === 'comma' ? 'Comma' : 'Semicolon'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newline">New line</SelectItem>
              <SelectItem value="space">Space</SelectItem>
              <SelectItem value="comma">Comma</SelectItem>
              <SelectItem value="semicolon">Semicolon</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="numbering-select">Numbering</Label>
          <Select value={settings.numbering} onValueChange={(v) => set({ numbering: v })}>
            <SelectTrigger id="numbering-select" className="min-h-11 w-full">
              <span>{settings.numbering === 'none' ? 'None' : settings.numbering === 'number' ? '1, 2, 3…' : settings.numbering === 'zero' ? '0, 1, 2…' : 'a, b, c…'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              <SelectItem value="number">1, 2, 3…</SelectItem>
              <SelectItem value="zero">0, 1, 2…</SelectItem>
              <SelectItem value="letter">a, b, c…</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="prefix-input">Prefix</Label>
            <Input
              id="prefix-input"
              value={settings.prefix}
              onChange={(e) => set({ prefix: e.target.value })}
              placeholder="e.g. #"
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="suffix-input">Suffix</Label>
            <Input
              id="suffix-input"
              value={settings.suffix}
              onChange={(e) => set({ suffix: e.target.value })}
              placeholder="e.g. ."
              className="min-h-11"
            />
          </div>
        </div>
      </div>

      <Button onClick={handleRun} className="min-h-11 w-full sm:w-auto">
        Generate
      </Button>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Output</Label>
            <span className="text-xs text-muted-foreground">
              {count.toLocaleString()} × {text.split('\n').length} line(s)
            </span>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-md border border-border bg-background p-3">
            <pre className="whitespace-pre-wrap text-sm break-words">{result}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>
              Copy
            </Button>
            <DownloadAllButton files={handleDownload()} archiveName="repeated-text.txt" />
          </div>
        </div>
      )}
    </div>
  )
}