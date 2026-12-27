'use client'

// Tweet Thread Splitter — splits long text into numbered tweet-sized chunks.
// All processing happens in this tab; no text is ever sent off-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  copyWithFeedback,
  DownloadAllButton,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { tweetLength: 280 }

export function TweetSplitterTool() {
  const [text, setText] = useState('')
  const [chunks, setChunks] = useState<string[]>([])
  const [settings, set] = useToolSettings('tweet-splitter', DEFAULTS)

  const splitText = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Paste some text first.')
      setChunks([])
      return
    }

    const max = Math.max(50, Math.min(1000, settings.tweetLength || 280))
    const words = trimmed.split(/\s+/)
    const parts: string[] = []
    let current = ''

    for (const word of words) {
      if (current && current.length + 1 + word.length > max) {
        parts.push(current)
        current = word
      } else {
        current = current ? `${current} ${word}` : word
      }
    }
    if (current) parts.push(current)

    setChunks(parts)
    if (parts.length === 0) {
      toast.error('No tweets could be generated.')
    }
  }, [text, settings.tweetLength])

  const threadText = useMemo(() => {
    return chunks.map((chunk, i) => `${i + 1}/${chunks.length} ${chunk}`).join('\n\n')
  }, [chunks])

  const handleDownload = useCallback(() => {
    if (chunks.length === 0) return
    const blob = new Blob([threadText], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'tweet-thread.txt')
  }, [chunks, threadText])

  const handleCopySingle = useCallback((textToCopy: string) => {
    copyWithFeedback(textToCopy)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your text is processed in this tab and never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="tweet-input">Your long text</Label>
        <Textarea
          id="tweet-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type the text you want to turn into a thread…"
          rows={8}
          className="min-h-11 resize-y"
        />
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {text.length.toLocaleString()} characters
          </p>
          <TwoStepClear
            question="Clear all text?"
            onErase={() => { setText(''); setChunks([]) }}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tweet-length">Tweet length</Label>
        <input
          id="tweet-length"
          type="number"
          min={50}
          max={1000}
          value={settings.tweetLength}
          onChange={(e) => set({ tweetLength: Number(e.target.value) })}
          className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
        <p className="text-xs text-muted-foreground">
          Default is 280 characters. Numbers below 50 or above 1000 are clamped.
        </p>
      </div>

      <Button onClick={splitText} className="min-h-11 w-full sm:w-auto">
        Split into tweets
      </Button>

      {chunks.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(threadText)}
            >
              Copy whole thread
            </Button>
            <DownloadAllButton
              files={[{ name: 'tweet-thread.txt', blob: new Blob([threadText], { type: 'text/plain;charset=utf-8' }) }]}
              archiveName="tweet-thread.zip"
            />
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download .txt
            </Button>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">
              {chunks.length} tweet{chunks.length === 1 ? '' : 's'} ready
            </p>
            <div className="space-y-3">
              {chunks.map((chunk, i) => (
                <div
                  key={i}
                  className="rounded-md border border-border bg-background p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <p className="text-xs font-medium text-muted-foreground">
                        {i + 1}/{chunks.length}
                      </p>
                      <p className="mt-1 break-words text-sm">{chunk}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11 shrink-0"
                      onClick={() => handleCopySingle(chunk)}
                      aria-label={`Copy tweet ${i + 1}`}
                    >
                      Copy
                    </Button>
                  </div>
                  <p className="mt-2 text-right text-xs text-muted-foreground">
                    {chunk.length} / {settings.tweetLength} chars
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
