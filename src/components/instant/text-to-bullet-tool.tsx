'use client'

// Text To Bullets — converts loose sentences into a clean bulleted list.
// All text processing happens on this device; nothing is ever uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { splitMode: 'line' as 'line' | 'sentence' }

function splitIntoSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 0)
}

export function TextToBulletTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<string[]>([])
  const [settings, set] = useToolSettings('text-to-bullet', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed) {
      toast.error('Paste some text first.')
      return
    }

    const lines = settings.splitMode === 'sentence'
      ? splitIntoSentences(trimmed)
      : trimmed.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0)

    if (lines.length === 0) {
      toast.error('No text found to convert.')
      return
    }

    setResult(lines)
  }, [value, settings.splitMode])

  const bulletedText = result.map(line => `- ${line}`).join('\n')

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="text-input">Your text</Label>
        <Textarea
          id="text-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste loose sentences here…"
          className="min-h-32"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="split-mode">Split by</Label>
        <Select value={settings.splitMode} onValueChange={(v: 'line' | 'sentence') => set({ splitMode: v })}>
          <SelectTrigger id="split-mode" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Split by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="line">Line breaks</SelectItem>
            <SelectItem value="sentence">Sentences</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Convert to bullets
      </Button>

      {result.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Label>Result</Label>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(bulletedText)}
              >
                Copy
              </Button>
              <DownloadAllButton
                files={[{ name: 'bullets.txt', blob: new Blob([bulletedText], { type: 'text/plain' }) }]}
                archiveName="bullets.zip"
              />
            </div>
          </div>
          <ul className="space-y-1 rounded-md border bg-background p-4 text-sm">
            {result.map((line, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-muted-foreground">-</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
