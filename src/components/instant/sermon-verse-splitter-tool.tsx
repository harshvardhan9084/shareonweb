'use client'

// Sermon Verse Splitter — splits a Bible passage into individual numbered
// verses, optionally chunked for reading aloud. Everything runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  chunkSize: 5,
}

export function SermonVerseSplitterTool() {
  const [passage, setPassage] = useState('')
  const [chunking, setChunking] = useState(false)
  const [settings, set] = useToolSettings('sermon-verse-splitter', DEFAULTS)

  const verses = useMemo(() => {
    const lines = passage.split(/\n+/).map(l => l.trim()).filter(Boolean)
    const out: { ref: string; text: string }[] = []
    let book = ''
    let chapter = ''
    for (const line of lines) {
      const refMatch = line.match(/^(\d+\s+[A-Za-z]+|[A-Za-z]+)(\s+\d+)?(:\d+)?/)
      if (refMatch) {
        const fullRef = refMatch[0]
        const bookPart = refMatch[1]
        const chapPart = refMatch[2]?.trim() || ''
        const versePart = refMatch[3]?.slice(1) || ''
        if (chapPart) {
          book = bookPart
          chapter = chapPart
        } else if (bookPart && !versePart) {
          book = bookPart
          chapter = ''
        }
        const rest = line.slice(fullRef.length).trim()
        if (rest) {
          const ref = `${book} ${chapter}:${versePart}`.trim()
          out.push({ ref, text: rest })
        }
      } else {
        if (out.length > 0) {
          out[out.length - 1].text += ' ' + line
        }
      }
    }
    return out
  }, [passage])

  const chunks = useMemo(() => {
    if (!chunking) return []
    const size = settings.chunkSize
    const result: { refs: string; lines: string[] }[] = []
    for (let i = 0; i < verses.length; i += size) {
      const slice = verses.slice(i, i + size)
      const first = slice[0].ref
      const last = slice[slice.length - 1].ref
      const refs = first === last ? first : `${first}–${last}`
      result.push({ refs, lines: slice.map(v => `${v.ref} ${v.text}`) })
    }
    return result
  }, [verses, chunking, settings.chunkSize])

  const outputText = useMemo(() => {
    if (!chunking) {
      return verses.map(v => `${v.ref} ${v.text}`).join('\n')
    }
    return chunks.map(c => `[${c.refs}]\n` + c.lines.join('\n')).join('\n\n')
  }, [verses, chunks, chunking])

  const handleRun = useCallback(() => {
    if (verses.length === 0) {
      toast.error('Paste a Bible passage first.')
    }
  }, [verses.length])

  const handleCopy = useCallback(() => {
    if (!outputText) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(outputText)
  }, [outputText])

  const handleDownload = useCallback(() => {
    if (!outputText) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([outputText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'sermon-verses.txt'
    a.click()
    URL.revokeObjectURL(url)
  }, [outputText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your passage is processed entirely in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="passage-input">Bible passage</Label>
        <Textarea
          id="passage-input"
          value={passage}
          onChange={(e) => setPassage(e.target.value)}
          placeholder="Paste a passage like: John 3:16 For God so loved..."
          className="min-h-32"
        />
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="chunk-toggle">Chunk for reading aloud</Label>
          <div className="flex items-center gap-2">
            <button
              id="chunk-toggle"
              type="button"
              onClick={() => setChunking(v => !v)}
              className={`min-h-11 rounded-md border px-4 text-sm font-medium transition-colors ${chunking ? 'bg-primary text-primary-foreground' : 'bg-background'}`}
            >
              {chunking ? 'On' : 'Off'}
            </button>
            {chunking && (
              <Select
                value={String(settings.chunkSize)}
                onValueChange={(v) => set({ chunkSize: Number(v) })}
              >
                <SelectTrigger id="chunk-size" className="min-h-11 w-28">
                  <span>{settings.chunkSize} verses</span>
                </SelectTrigger>
                <SelectContent>
                  {[3, 4, 5, 6, 7, 8, 10].map(n => (
                    <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleRun} className="min-h-11">Split verses</Button>
        <Button variant="outline" onClick={handleCopy} className="min-h-11">Copy</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">Download .txt</Button>
        <TwoStepClear
          onErase={() => { setPassage(''); setChunking(false) }}
          question="Clear the passage?"
        />
      </div>
      {verses.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {verses.length} verse{verses.length !== 1 ? 's' : ''}
              {chunking && <> · {chunks.length} chunk{chunks.length !== 1 ? 's' : ''}</>}
            </p>
          </div>
          <div className="max-h-80 overflow-y-auto rounded-md border bg-background p-3 text-sm whitespace-pre-wrap">
            {outputText}
          </div>
        </div>
      )}
    </div>
  )
}