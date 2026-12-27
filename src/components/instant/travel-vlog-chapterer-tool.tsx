'use client'

// Travel Vlog Chapterer — turns a pasted travel diary or transcript into
// coherent YouTube chapters by detecting location/time phrases. All text
// processing happens locally in this tab; no text is ever uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { length: 4, timestamps: true }

const LOCATION_PATTERN = /(?:arrived\s+(?:at|in|on)|reached|landed\s+(?:at|in)|visited|explored|stopped\s+(?:at|in)|headed\s+(?:to|for)|went\s+(?:to|for)|drove\s+(?:to|through)|flew\s+(?:to|into)|checked\s+into|departed\s+(?:from|to)|left\s+(?:for|from)|walked\s+(?:through|around)|trekked\s+(?:to|through)|took\s+a\s+(?:train|bus|ferry|flight)\s+to)/i
const TIME_PATTERN = /(?:morning|afternoon|evening|night|midnight|noon|dawn|dusk|sunrise|sunset)|(?:day\s+\d+)|(?:\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i
const TIMESTAMP_PATTERN = /(?:\d{1,2}:\d{2}(?::\d{2})?)\s*(?:-|–|to)?\s*(?:\d{1,2}:\d{2}(?::\d{2})?)?/i

function splitIntoSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function extractTimestamp(sentence: string): string | null {
  const match = sentence.match(TIMESTAMP_PATTERN)
  if (!match) return null
  const parts = match[0].split(/\s*[-–to]\s*/)
  return parts[0].trim()
}

function detectChapterStart(sentence: string, extractTs: boolean): { isStart: boolean; timestamp: string | null } {
  const hasLocation = LOCATION_PATTERN.test(sentence)
  const hasTime = TIME_PATTERN.test(sentence)
  if (!hasLocation && !hasTime) return { isStart: false, timestamp: null }
  const timestamp = extractTs ? extractTimestamp(sentence) : null
  return { isStart: true, timestamp }
}

function buildChapters(text: string, maxSentences: number, extractTs: boolean) {
  const sentences = splitIntoSentences(text)
  if (sentences.length === 0) return []

  const starts: { index: number; timestamp: string | null }[] = []
  sentences.forEach((s, i) => {
    const det = detectChapterStart(s, extractTs)
    if (det.isStart) starts.push({ index: i, timestamp: det.timestamp })
  })

  if (starts.length === 0) {
    return [{ title: 'Intro', start: '0:00', sentences: sentences }]
  }

  const chapters: { title: string; start: string; sentences: string[] }[] = []
  starts.forEach((start, i) => {
    const endIndex = i + 1 < starts.length ? starts[i + 1].index : sentences.length
    const chapterSentences = sentences.slice(start.index, endIndex)
    const title = chapterSentences[0].replace(TIMESTAMP_PATTERN, '').trim().slice(0, 60) || 'Chapter'
    const startTime = start.timestamp || (i === 0 ? '0:00' : '')
    chapters.push({ title, start: startTime, sentences: chapterSentences })
  })

  const merged = chapters.filter((c) => c.sentences.length > 0)
  return merged
}

function formatYouTube(chapters: { title: string; start: string; sentences: string[] }[]): string {
  return chapters
    .map((c) => {
      const time = c.start || '0:00'
      const title = c.title.replace(/^[^a-zA-Z0-9]+/, '').trim()
      return `${time} ${title}`
    })
    .join('\n')
}

export function TravelVlogChaptererTool() {
  const [text, setText] = useState('')
  const [chapters, setChapters] = useState<{ title: string; start: string; sentences: string[] }[]>([])
  const [settings, set] = useToolSettings('travel-vlog-chapterer', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Paste a travel diary or transcript first.')
      return
    }
    const result = buildChapters(trimmed, settings.length, settings.timestamps)
    setChapters(result)
    if (result.length === 1 && result[0].title === 'Intro') {
      toast('No location/time phrases found — created a single Intro chapter.')
    }
  }, [text, settings.length, settings.timestamps])

  const youtubeOutput = useMemo(() => formatYouTube(chapters), [chapters])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your diary is processed only in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="diary">Travel diary or transcript</Label>
        <Textarea
          id="diary"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your diary here, e.g. 'Day 1 morning arrived in Paris, visited the Eiffel Tower...'"
          className="min-h-40"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="length">Chapter length: {settings.length} {settings.length === 1 ? 'sentence' : 'sentences'}</Label>
        <Slider
          id="length"
          min={1}
          max={10}
          step={1}
          value={[settings.length]}
          onValueChange={(v) => set({ length: v[0] })}
          className="w-full"
        />
      </div>
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="ts">Extract timestamps</Label>
        <Switch id="ts" checked={settings.timestamps} onCheckedChange={(v) => set({ timestamps: v })} />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate chapters</Button>
      {chapters.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium">Chapters</h2>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(youtubeOutput)}>Copy YouTube format</Button>
          </div>
          <div className="rounded-md border bg-background p-3 space-y-2">
            {chapters.map((c, i) => (
              <div key={i} className="flex gap-2 text-sm">
                <span className="tabular-nums text-muted-foreground">{c.start || '0:00'}</span>
                <span className="flex-1">{c.title}</span>
              </div>
            ))}
          </div>
          <pre className="whitespace-pre-wrap rounded-md border bg-background p-3 text-xs">{youtubeOutput}</pre>
        </div>
      )}
    </div>
  )
}
