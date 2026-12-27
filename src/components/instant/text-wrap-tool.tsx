'use client'

// Text Wrapper — wraps text to a chosen column width with smart word breaking.
// All processing happens in this tab; nothing leaves your device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, PasteButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { width: 80 }

export function TextWrapTool() {
  const [text, setText] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('text-wrap', DEFAULTS)

  const wrapText = useCallback((input: string, width: number): string => {
    if (width < 10) width = 10
    if (width > 200) width = 200
    const paragraphs = input.split(/\n{2,}/)
    return paragraphs.map((para) => {
      const words = para.trim().split(/\s+/)
      const lines: string[] = []
      let current = ''
      for (const word of words) {
        if (current.length + word.length + 1 <= width) {
          current = current ? `${current} ${word}` : word
        } else {
          if (current) lines.push(current)
          if (word.length > width) {
            for (let i = 0; i < word.length; i += width) {
              lines.push(word.slice(i, i + width))
            }
            current = ''
          } else {
            current = word
          }
        }
      }
      if (current) lines.push(current)
      return lines.join('\n')
    }).join('\n\n')
  }, [])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some text first.')
      setResult('')
      return
    }
    const out = wrapText(text, settings.width)
    setResult(out)
  }, [text, settings.width, wrapText])

  const handlePaste = useCallback((pasted: string) => {
    setText(pasted)
    const out = wrapText(pasted, settings.width)
    setResult(out)
  }, [settings.width, wrapText])

  const handleWidthChange = useCallback((value: string) => {
    const w = parseInt(value, 10)
    if (!isNaN(w)) set({ width: w })
  }, [set])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([result], { type: 'text/plain' }), 'wrapped-text.txt')
  }, [result])

  const charCount = useMemo(() => result.length, [result])
  const lineCount = useMemo(() => result ? result.split('\n').length : 0, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="text-input">Your text</Label>
        <Textarea
          id="text-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type text to wrap…"
          className="min-h-32"
        />
        <PasteButton target="text input" onPaste={handlePaste} />
        <TwoStepClear
          question="Clear the text and result?"
          onErase={() => { setText(''); setResult('') }}
        />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2 min-w-[180px]">
          <Label htmlFor="width-select">Column width (characters)</Label>
          <Select value={String(settings.width)} onValueChange={handleWidthChange}>
            <SelectTrigger id="width-select" className="min-h-11 w-full">
              <SelectValue placeholder="Width" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="40">40</SelectItem>
              <SelectItem value="60">60</SelectItem>
              <SelectItem value="80">80</SelectItem>
              <SelectItem value="100">100</SelectItem>
              <SelectItem value="120">120</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11">Wrap text</Button>
      </div>
      {result && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">{charCount} chars · {lineCount} lines</span>
          </div>
          <div className="rounded-md border bg-background p-3">
            <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed">{result}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download .txt</Button>
          </div>
        </div>
      )}
    </div>
  )
}
