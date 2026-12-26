'use client'

// Tweet Thread Splitter — splits long text into numbered tweet-sized chunks.
// Everything runs on-device in this tab; no text leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, MessageSquareText } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function TweetSplitterTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('tweet-splitter', {
    chunkSize: 280,
  })

  const chunks = useMemo(() => {
    const text = value.trim()
    if (!text) return []
    const size = Math.max(20, Math.min(500, settings.chunkSize))
    const sentences = text.match(/[^.!?]+[.!?]*\s*/g) || [text]
    const out: string[] = []
    let current = ''

    for (const sentence of sentences) {
      if ((current + sentence).length > size && current) {
        out.push(current.trim())
        current = sentence
      } else {
        current += sentence
      }
    }
    if (current.trim()) out.push(current.trim())

    // Hard-split any chunk still over the limit
    return out.flatMap((chunk) => {
      if (chunk.length <= size) return [chunk]
      const pieces: string[] = []
      for (let i = 0; i < chunk.length; i += size) {
        pieces.push(chunk.slice(i, i + size))
      }
      return pieces
    })
  }, [value, settings.chunkSize])

  const threadText = useMemo(
    () => chunks.map((c, i) => `Tweet ${i + 1}/${chunks.length}:\n${c}`).join('\n\n'),
    [chunks],
  )

  const copyThread = useCallback(() => {
    if (!threadText) {
      toast.error('Nothing to copy yet — type some text first.')
      return
    }
    copyWithFeedback(threadText)
  }, [threadText])

  const downloadThread = useCallback(() => {
    if (!threadText) {
      toast.error('Nothing to download yet — type some text first.')
      return
    }
    const blob = new Blob([threadText], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('tweet-thread.txt'))
  }, [threadText])

  const clearAll = useCallback(() => {
    setValue('')
    toast.success('Input cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Runs entirely in this tab. Your text never leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="tweet-input">Your long text</Label>
        <Textarea
          id="tweet-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste or type a long piece of text here…"
          className="min-h-40"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="chunk-size">Max characters per tweet</Label>
          <span className="text-sm text-muted-foreground">{settings.chunkSize}</span>
        </div>
        <Slider
          id="chunk-size"
          min={120}
          max={500}
          step={10}
          value={[settings.chunkSize]}
          onValueChange={([v]) => setSettings({ chunkSize: v })}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={copyThread} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy whole thread
        </Button>
        <Button onClick={downloadThread} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download .txt
        </Button>
        <TwoStepClear onConfirm={clearAll} />
      </div>

      {chunks.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">
              {chunks.length} {chunks.length === 1 ? 'tweet' : 'tweets'}
            </h2>
          </div>
          {chunks.map((chunk, i) => (
            <div key={i} className="rounded-md border border-border bg-background p-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Tweet {i + 1}/{chunks.length}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(chunk)}
                >
                  <Copy className="mr-1 h-3 w-3" /> Copy
                </Button>
              </div>
              <p className="text-sm whitespace-pre-wrap">{chunk}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
