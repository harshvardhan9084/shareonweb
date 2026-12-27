'use client'

// Readability Score — Flesch Reading Ease & Grade Level
// Counts syllables, words, and sentences locally with pure JS.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { DownloadAllButton, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { scale: 'us' }

const VOWEL_RE = /[aeiouy]/gi
const NON_ALPHA_RE = /[^a-z]/gi

function countSyllables(word: string): number {
  const lower = word.toLowerCase()
  if (lower.length <= 3) return 1
  let count = 0
  let prevVowel = false
  for (const ch of lower) {
    const isVowel = /[aeiouy]/.test(ch)
    if (isVowel && !prevVowel) count++
    prevVowel = isVowel
  }
  if (lower.endsWith('e') && count > 1) count--
  return Math.max(1, count)
}

function countWords(text: string): number {
  const m = text.match(/\b[\w'-]+\b/g)
  return m ? m.length : 0
}

function countSentences(text: string): number {
  const m = text.match(/[^.!?]+[.!?]+/g)
  if (m) return m.length
  const trimmed = text.trim()
  return trimmed.length > 0 ? 1 : 0
}

function countSyllablesTotal(text: string): number {
  const words = text.match(/\b[\w'-]+\b/g) || []
  return words.reduce((sum, w) => sum + countSyllables(w), 0)
}

function ratingFor(score: number): string {
  if (score >= 90) return 'Very easy to read'
  if (score >= 80) return 'Easy to read'
  if (score >= 70) return 'Fairly easy to read'
  if (score >= 60) return 'Plain English'
  if (score >= 50) return 'Fairly difficult'
  if (score >= 30) return 'Difficult'
  return 'Very difficult'
}

export function FleschScoreTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('flesch-score', DEFAULTS)

  const stats = useMemo(() => {
    const words = countWords(text)
    const sentences = countSentences(text)
    const syllables = countSyllablesTotal(text)
    let ease = 0
    let grade = 0
    if (words > 0 && sentences > 0) {
      ease = 206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words)
      grade = 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59
      if (settings.scale === 'uk') ease = 206.835 - 1.3 * (words / sentences) - 60 * (syllables / words)
    }
    return {
      words,
      sentences,
      syllables,
      ease: Math.max(0, Math.min(100, ease)),
      grade: Math.max(0, grade),
      rating: ratingFor(ease),
    }
  }, [text, settings.scale])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Type or paste some text first.')
      return
    }
    toast.success('Scores updated.')
  }, [text])

  const summary = `Flesch Reading Ease: ${stats.ease.toFixed(1)} (${stats.rating})\nFlesch-Kincaid Grade Level: ${stats.grade.toFixed(1)}\nWords: ${stats.words}\nSentences: ${stats.sentences}\nSyllables: ${stats.syllables}`

  const handleDownload = useCallback(() => {
    const blob = new Blob([summary], { type: 'text/plain' })
    downloadBlob(blob, 'readability-score.txt')
  }, [summary])

  const handleFile = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setText(String(reader.result || ''))
    }
    reader.readAsText(file)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your text never leaves your device." />
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="flesch-input">Your text</Label>
          <TwoStepClear
            question="Clear all text?"
            onErase={() => setText('')}
            confirmLabel="Clear"
            keepLabel="Keep"
          />
        </div>
        <Textarea
          id="flesch-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your text here…"
          className="min-h-44"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select value={settings.scale} onValueChange={(v) => set({ scale: v })}>
          <SelectTrigger id="scale-select" className="min-h-11 w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="us">US scale</SelectItem>
            <SelectItem value="uk">UK scale</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={run} className="min-h-11">Score text</Button>
        <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(summary)}>Copy summary</Button>
        <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download</Button>
      </div>
      {text.trim() && (
        <Card>
          <CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">Flesch Reading Ease</p>
              <p className="text-2xl font-semibold">{stats.ease.toFixed(1)}</p>
              <p className="text-xs text-muted-foreground">{stats.rating}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Grade Level</p>
              <p className="text-2xl font-semibold">{stats.grade.toFixed(1)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Words</p>
              <p className="text-lg">{stats.words}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Sentences</p>
              <p className="text-lg">{stats.sentences}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Syllables</p>
              <p className="text-lg">{stats.syllables}</p>
            </div>
          </CardContent>
        </Card>
      )}
      <DownloadAllButton files={[{ name: 'readability-score.txt', blob: new Blob([summary], { type: 'text/plain' }) }]} archiveName="readability.zip" />
    </div>
  )
}
