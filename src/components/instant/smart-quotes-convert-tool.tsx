'use client'

// Smart Quotes Converter — converts straight quotes to curly typographic quotes
// and back, entirely on-device with plain string logic.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { direction: 'straight-to-curly' as 'straight-to-curly' | 'curly-to-straight' }

export function SmartQuotesConvertTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('smart-quotes-convert', DEFAULTS)

  const result = useMemo(() => {
    if (!input) return ''
    if (settings.direction === 'straight-to-curly') {
      // Convert straight double quotes: opening after whitespace/start, closing otherwise.
      // Convert straight apostrophes to right single quote (typographic convention).
      let out = ''
      let prev = ''
      for (const ch of input) {
        if (ch === '"') {
          out += /\s|^|[(\[{<]/.test(prev) ? '“' : '”'
        } else if (ch === "'") {
          out += '’'
        } else {
          out += ch
        }
        prev = ch
      }
      return out
    } else {
      // Curly to straight: map all four curly quotes to straight equivalents.
      return input
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
    }
  }, [input, settings.direction])

  const handleCopy = useCallback(async () => {
    if (!result) {
      toast.error('Nothing to copy — enter some text first.')
      return
    }
    await copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — enter some text first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'smart-quotes.txt')
  }, [result])

  const handleClear = useCallback(() => {
    setInput('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your text is processed right here in this tab — nothing is ever sent to a server." />
      <div className="space-y-2">
        <Label htmlFor="smart-quotes-input">Your text</Label>
        <Textarea
          id="smart-quotes-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type or paste text with straight quotes…"
          className="min-h-32"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="direction-select">Direction</Label>
        <Select value={settings.direction} onValueChange={(v) => set({ direction: v as 'straight-to-curly' | 'curly-to-straight' })}>
          <SelectTrigger id="direction-select" className="min-h-11 w-full sm:w-auto">
            <SelectValue placeholder="Choose direction" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="straight-to-curly">Straight → Curly</SelectItem>
            <SelectItem value="curly-to-straight">Curly → Straight</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">Copy result</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">Download .txt</Button>
        <TwoStepClear
          question="Clear input text?"
          onErase={handleClear}
        />
      </div>
      {result && (
        <div className="rounded-md border bg-background p-3">
          <p className="text-sm font-medium text-muted-foreground mb-2">Converted output</p>
          <p className="whitespace-pre-wrap break-words text-sm">{result}</p>
        </div>
      )}
    </div>
  )
}