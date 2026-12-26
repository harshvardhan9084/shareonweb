'use client'

// Text Wrapper — wraps text to a chosen column width with smart word breaking.
// All logic runs locally in this tab; nothing is transmitted anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TextWrapTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, setSettings] = useToolSettings('text-wrap', { width: 72 })

  const wrapText = useCallback((text: string, width: number) => {
    if (!text.trim()) return ''
    const paragraphs = text.split(/\n{2,}/)
    const wrapped = paragraphs.map((paragraph) => {
      const words = paragraph.split(/\s+/).filter(Boolean)
      const lines: string[] = []
      let line = ''
      for (const word of words) {
        if (word.length > width) {
          if (line) {
            lines.push(line)
            line = ''
          }
          let remaining = word
          while (remaining.length > width) {
            lines.push(remaining.slice(0, width))
            remaining = remaining.slice(width)
          }
          line = remaining
        } else if (((line ? line + ' ' : '') + word).length <= width) {
          line = line ? line + ' ' + word : word
        } else {
          lines.push(line)
          line = word
        }
      }
      if (line) lines.push(line)
      return lines.join('\n')
    })
    return wrapped.join('\n\n')
  }, [])

  const run = useCallback(() => {
    const out = wrapText(input, settings.width)
    setResult(out)
    if (!out) toast.error('Enter some text to wrap.')
  }, [input, settings.width, wrapText])

  const handleClear = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('wrapped-text.txt'))
  }, [result])

  const charCount = useMemo(() => input.length, [input])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="wrap-input">Your text</Label>
        <Textarea
          id="wrap-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste or type text to wrap..."
          rows={6}
          className="min-h-11 resize-y"
        />
        <p className="text-xs text-muted-foreground">{charCount} characters</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="wrap-width">Column width: {settings.width} characters</Label>
        <Slider
          id="wrap-width"
          min={10}
          max={120}
          step={1}
          value={[settings.width]}
          onValueChange={(v) => setSettings({ width: v[0] ?? 72 })}
          className="min-h-11"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          Wrap text
        </Button>
        <TwoStepClear onClear={handleClear} className="min-h-11" />
      </div>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="wrap-output">Wrapped result</Label>
          <div className="flex items-start gap-2">
            <code
              id="wrap-output"
              className="flex-1 whitespace-pre-wrap break-words rounded-md border bg-background p-3 text-sm"
            >
              {result}
            </code>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
                aria-label="Copy wrapped text"
              >
                <Copy className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
                aria-label="Download wrapped text"
              >
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
