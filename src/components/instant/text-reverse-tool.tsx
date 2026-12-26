'use client'

// Text Reverser — reverses characters, words, or line order instantly.
// All processing happens in this tab with plain browser APIs; no text is
// ever sent to a server.

import { useCallback, useState } from 'react'
import { ArrowRightLeft, Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Mode = 'chars' | 'words' | 'lines'

export function TextReverseTool() {
  const [value, setValue] = useState('')
  const [mode, setMode] = useState<Mode>('chars')
  const settings = useToolSettings('sow-text-reverse-settings-v1', { mode: 'chars' as Mode })

  const reverse = useCallback((input: string, m: Mode): string => {
    if (!input) return ''
    if (m === 'chars') return [...input].reverse().join('')
    if (m === 'words') {
      const words = input.trim().split(/\s+/)
      return words.filter(w => w.length > 0).reverse().join(' ')
    }
    return input.split('\n').reverse().join('\n')
  }, [])

  const result = reverse(value, mode)

  const handleModeChange = useCallback((next: Mode) => {
    setMode(next)
    settings.set({ mode: next })
  }, [settings])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy — type some text first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download — type some text first.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('reversed-text.txt'))
  }, [result])

  const handleClear = useCallback(() => {
    if (!value) {
      toast.error('Nothing to clear — the input is already empty.')
      return
    }
    setValue('')
    toast.success('Input cleared.')
  }, [value])

  useRunShortcut(() => {
    if (value) setValue(reverse(value, mode))
    else toast.error('Type some text first.')
  })

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="reverse-input">Your text</Label>
        <Textarea
          id="reverse-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type or paste text here…"
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="space-y-2">
        <Label>Reverse mode</Label>
        <RadioGroup
          value={mode}
          onValueChange={(v) => handleModeChange(v as Mode)}
          className="flex flex-wrap gap-2"
        >
          <label className="flex items-center gap-2 rounded-md border border-border px-3 py-2 min-h-11 cursor-pointer">
            <RadioGroupItem value="chars" id="mode-chars" />
            <span className="text-sm">Characters</span>
          </label>
          <label className="flex items-center gap-2 rounded-md border border-border px-3 py-2 min-h-11 cursor-pointer">
            <RadioGroupItem value="words" id="mode-words" />
            <span className="text-sm">Words</span>
          </label>
          <label className="flex items-center gap-2 rounded-md border border-border px-3 py-2 min-h-11 cursor-pointer">
            <RadioGroupItem value="lines" id="mode-lines" />
            <span className="text-sm">Lines</span>
          </label>
        </RadioGroup>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reverse-output">Reversed result</Label>
        <div className="rounded-md border border-border bg-background p-3">
          <p id="reverse-output" className="whitespace-pre-wrap break-words font-mono text-sm text-foreground min-h-12">
            {result || <span className="text-muted-foreground">Your reversed text appears here…</span>}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
        <Button variant="ghost" onClick={handleClear} className="min-h-11 flex-1 sm:flex-none">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>

      <div className="text-xs text-muted-foreground">
        <ArrowRightLeft className="inline h-3 w-3 mr-1" />
        Tip: press Ctrl+Enter (or Cmd+Enter on Mac) to reverse and replace the input.
      </div>
    </div>
  )
}
