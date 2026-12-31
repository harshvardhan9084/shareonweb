'use client'

// Podcast Chapter Marker Tool — build Apple Podcasts-compatible chapter markers
// and JSON exports from timestamps and labels. All parsing and formatting
// happens in this tab, so nothing is uploaded or sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Plus, Trash2 } from 'lucide-react'

const DEFAULTS = { chapters: [] as { time: string; label: string }[] }

interface Chapter { time: string; label: string }

function parseTimeToSeconds(time: string): number | null {
  const parts = time.trim().split(':')
  if (parts.length < 2 || parts.length > 3) return null
  const nums = parts.map(p => Number(p))
  if (nums.some(n => !Number.isFinite(n) || n < 0)) return null
  if (parts.length === 2) {
    const [m, s] = nums
    if (s >= 60) return null
    return m * 60 + s
  }
  const [h, m, s] = nums
  if (m >= 60 || s >= 60) return null
  return h * 3600 + m * 60 + s
}

function formatSeconds(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

function parseTextToChapters(text: string): Chapter[] {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  const chapters: Chapter[] = []
  for (const line of lines) {
    const match = line.match(/^(\d{1,3}:\d{2}(?::\d{2})?)\s+(.+)$/)
    if (match) {
      chapters.push({ time: match[1], label: match[2].trim() })
    }
  }
  return chapters
}

function buildAppleChapters(chapters: Chapter[]): string {
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<chapters version="1.0">']
  for (const ch of chapters) {
    const secs = parseTimeToSeconds(ch.time)
    if (secs !== null) {
      lines.push(`  <chapter start="${secs}">`)
      lines.push(`    <title>${ch.label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</title>`)
      lines.push('  </chapter>')
    }
  }
  lines.push('</chapters>')
  return lines.join('\n')
}

export function PodcastChapterMarkerTool() {
  const [settings, set] = useToolSettings('podcast-chapter-marker', DEFAULTS)
  const [timeInput, setTimeInput] = useState('')
  const [labelInput, setLabelInput] = useState('')
  const [pasteText, setPasteText] = useState('')

  const chapters: Chapter[] = useMemo(() => settings.chapters || [], [settings.chapters])

  const validation = useMemo(() => {
    const errors: number[] = []
    let prev = -1
    chapters.forEach((ch, i) => {
      const secs = parseTimeToSeconds(ch.time)
      if (secs === null || secs <= prev) errors.push(i)
      else prev = secs
    })
    return errors
  }, [chapters])

  const addChapter = useCallback(() => {
    const t = timeInput.trim()
    const l = labelInput.trim()
    if (!t || !l) {
      toast.error('Enter a time and a label.')
      return
    }
    if (parseTimeToSeconds(t) === null) {
      toast.error('Time must be like 12:34 or 1:02:03.')
      return
    }
    const next = [...chapters, { time: t, label: l }]
    set({ chapters: next })
    setTimeInput('')
    setLabelInput('')
    toast.success('Chapter added.')
  }, [timeInput, labelInput, chapters, set])

  const removeChapter = useCallback((i: number) => {
    const next = chapters.filter((_, idx) => idx !== i)
    set({ chapters: next })
  }, [chapters, set])

  const handlePaste = useCallback((text: string) => {
    const parsed = parseTextToChapters(text)
    if (parsed.length === 0) {
      toast.error('No chapters found. Use lines like "12:34 Intro".')
      return
    }
    set({ chapters: [...chapters, ...parsed] })
    setPasteText('')
    toast.success(`Imported ${parsed.length} chapter${parsed.length > 1 ? 's' : ''}.`)
  }, [chapters, set])

  const appleXml = useMemo(() => buildAppleChapters(chapters), [chapters])
  const jsonOut = useMemo(() => JSON.stringify(chapters, null, 2), [chapters])

  const downloadApple = useCallback(() => {
    if (chapters.length === 0) {
      toast.error('Add at least one chapter first.')
      return
    }
    downloadBlob(new Blob([appleXml], { type: 'application/xml' }), 'chapters.xml')
  }, [chapters, appleXml])

  const downloadJson = useCallback(() => {
    if (chapters.length === 0) {
      toast.error('Add at least one chapter first.')
      return
    }
    downloadBlob(new Blob([jsonOut], { type: 'application/json' }), safeFilename('chapters.json'))
  }, [chapters, jsonOut])

  const run = useCallback(() => {
    if (chapters.length === 0) {
      toast.error('Add at least one chapter first.')
      return
    }
    if (validation.length > 0) {
      toast.error('Some timestamps are not increasing. Fix them first.')
      return
    }
    toast.success('Chapters are valid and ready to copy or download.')
  }, [chapters, validation])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your episode data never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="chapter-time">Time</Label>
        <Input
          id="chapter-time"
          placeholder="12:34"
          value={timeInput}
          onChange={(e) => setTimeInput(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="chapter-label">Label</Label>
        <Input
          id="chapter-label"
          placeholder="Intro"
          value={labelInput}
          onChange={(e) => setLabelInput(e.target.value)}
          className="min-h-11"
        />
      </div>
      <Button onClick={addChapter} className="min-h-11 w-full sm:w-auto">
        <Plus className="mr-2 h-4 w-4" /> Add Chapter
      </Button>

      <div className="space-y-2">
        <Label htmlFor="paste-chapters">Paste plain-text list</Label>
        <Textarea
          id="paste-chapters"
          placeholder={'12:34 Intro\n25:10 Main topic\n48:00 Q&A'}
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          rows={3}
          className="min-h-11"
        />
        <Button
          variant="outline"
          className="min-h-11 w-full sm:w-auto"
          onClick={() => handlePaste(pasteText)}
          disabled={!pasteText.trim()}
        >
          Import from text
        </Button>
      </div>

      {chapters.length > 0 && (
        <div className="space-y-2">
          <Label>Chapters</Label>
          <div className="rounded-md border divide-y divide-border">
            {chapters.map((ch, i) => (
              <div key={i} className="flex items-center gap-2 p-3">
                <span className={`font-mono text-sm ${validation.includes(i) ? 'text-destructive' : ''}`}>
                  {ch.time}
                </span>
                <span className="flex-1 text-sm break-all">{ch.label}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 min-w-11"
                  onClick={() => removeChapter(i)}
                  aria-label={`Remove chapter ${ch.label}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          {validation.length > 0 && (
            <p className="text-sm text-destructive">Timestamps must be in increasing order.</p>
          )}
        </div>
      )}

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Validate</Button>

      <TwoStepClear
        question="Clear all chapters?"
        onErase={() => set({ chapters: [] })}
      />

      {chapters.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(appleXml)}>
              Copy Apple XML
            </Button>
            <Button variant="outline" className="min-h-11" onClick={downloadApple}>
              Download Apple XML
            </Button>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(jsonOut)}>
              Copy JSON
            </Button>
            <Button variant="outline" className="min-h-11" onClick={downloadJson}>
              Download JSON
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}