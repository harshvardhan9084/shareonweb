'use client'

// Text Reverser — flips characters, words, or line order in your browser.
// Everything stays on this device; no data is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'characters' }

function reverseCharacters(text: string): string {
  return text.split('').reverse().join('')
}

function reverseWords(text: string): string {
  return text.split(/\s+/).reverse().join(' ')
}

function reverseLines(text: string): string {
  return text.split('\n').reverse().join('\n')
}

export function TextReverseTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('text-reverse', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Type or paste some text first.')
      setResult('')
      return
    }
    const reversed =
      settings.mode === 'words'
        ? reverseWords(input)
        : settings.mode === 'lines'
          ? reverseLines(input)
          : reverseCharacters(input)
    setResult(reversed)
  }, [input, settings.mode])

  const handleClear = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  const handleDownload = useCallback((): { name: string; blob: Blob }[] => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return []
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    return [{ name: 'reversed-text.txt', blob }]
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="reverse-input">Your text</Label>
        <Textarea
          id="reverse-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type or paste text here…"
          className="min-h-32"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="reverse-mode">Reversal mode</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
          <SelectTrigger id="reverse-mode" className="min-h-11 w-full sm:w-56">
            <SelectValue placeholder="Choose mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="characters">Characters</SelectItem>
            <SelectItem value="words">Words</SelectItem>
            <SelectItem value="lines">Lines</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Reverse
        </Button>
        <TwoStepClear
          question="Clear both input and result?"
          onErase={handleClear}
          className="min-h-11 w-full sm:w-auto"
        />
      </div>

      {result && (
        <div className="space-y-2">
          <Label htmlFor="reverse-result">Reversed result</Label>
          <div className="flex flex-col gap-2 rounded-md border bg-background p-3">
            <code
              id="reverse-result"
              className="break-all whitespace-pre-wrap text-sm"
              aria-live="polite"
            >
              {result}
            </code>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                variant="outline"
                className="min-h-11 flex-1"
                onClick={() => copyWithFeedback(result)}
              >
                Copy
              </Button>
              <DownloadAllButton files={handleDownload()} archiveName="reversed-text.zip" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
