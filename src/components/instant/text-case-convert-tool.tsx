'use client'

// Text Case Converter — switch text between sentence, Title, UPPER, lower
// and iNVERSE cases. All conversion happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'sentence' }

const MODES = [
  { value: 'sentence', label: 'Sentence case' },
  { value: 'title', label: 'Title Case' },
  { value: 'upper', label: 'UPPER CASE' },
  { value: 'lower', label: 'lower case' },
  { value: 'inverse', label: 'iNVERSE case' },
]

function toSentenceCase(text: string): string {
  return text
    .toLowerCase()
    .replace(/(^|\.|\!|\?|\s)([a-z])/g, (match, prefix: string, letter: string) => prefix + letter.toUpperCase())
}

function toTitleCase(text: string): string {
  return text.replace(/\w\S*/g, (word) => {
    if (/^[A-Z0-9]+$/.test(word) && word.length > 2) return word
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  })
}

function toInverseCase(text: string): string {
  return text
    .split('')
    .map((char) => {
      if (char === char.toUpperCase()) return char.toLowerCase()
      return char.toUpperCase()
    })
    .join('')
}

function convert(text: string, mode: string): string {
  switch (mode) {
    case 'title': return toTitleCase(text)
    case 'upper': return text.toUpperCase()
    case 'lower': return text.toLowerCase()
    case 'inverse': return toInverseCase(text)
    default: return toSentenceCase(text)
  }
}

export function TextCaseConvertTool() {
  const [text, setText] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('text-case-convert', DEFAULTS)

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Type or paste some text first.')
      return
    }
    setResult(convert(text, settings.mode))
  }, [text, settings.mode])

  useRunShortcut(run)

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain' }), 'converted-text.txt')
  }, [result])

  const handleClear = useCallback(() => {
    setText('')
    setResult('')
  }, [])

  const resultLabel = useMemo(() => {
    if (!result) return ''
    const mode = MODES.find((m) => m.value === settings.mode)
    return mode ? `Result (${mode.label})` : 'Result'
  }, [result, settings.mode])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="case-input">Your text</Label>
        <Textarea
          id="case-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste text here…"
          rows={4}
          className="min-h-11 resize-y"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2 sm:flex-1">
          <Label htmlFor="case-mode">Case style</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
            <SelectTrigger id="case-mode" className="min-h-11 w-full">
              <SelectValue placeholder="Choose a case style" />
            </SelectTrigger>
            <SelectContent>
              {MODES.map((m) => (
                <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Convert
        </Button>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="case-result" className="text-sm font-medium">{resultLabel}</Label>
            <TwoStepClear question="Clear result?" onErase={handleClear} />
          </div>
          <Textarea
            id="case-result"
            value={result}
            readOnly
            rows={4}
            className="min-h-11 resize-y bg-muted/50"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
