'use client'

// Vocabulary Builder Drill — creates a printable drill sheet from a word list.
// All processing happens in the browser; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { difficulty: 'medium' }

const scrambleWord = (word: string, difficulty: string): string => {
  const letters = word.split('')
  const len = letters.length
  if (len < 3) return word
  const keep = difficulty === 'easy' ? 2 : difficulty === 'hard' ? 0 : 1
  const inner = letters.slice(keep, len - 1)
  for (let i = inner.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[inner[i], inner[j]] = [inner[j], inner[i]]
  }
  const scrambled = [...letters.slice(0, keep), ...inner, ...letters.slice(len - 1)]
  return scrambled.join('')
}

const stripPunctuation = (word: string): string =>
  word.replace(/[^\p{L}\p{N}]+$/u, '')

export function ExamVocabGeneratorTool() {
  const [wordsText, setWordsText] = useState('')
  const [settings, set] = useToolSettings('exam-vocab-generator', DEFAULTS)

  const words = useMemo(
    () => wordsText.split(/\r?\n/).map((w) => w.trim()).filter(Boolean),
    [wordsText],
  )

  const sheetLines = useMemo(() => {
    if (words.length === 0) return ''
    return words
      .map((word) => {
        const clean = stripPunctuation(word)
        const scrambled = scrambleWord(clean, settings.difficulty)
        return `${scrambled}\n${word}\n________________________\n`
      })
      .join('\n')
  }, [words, settings.difficulty])

  const handleGenerate = useCallback(() => {
    if (words.length === 0) {
      toast.error('Enter at least one word first.')
      return
    }
    toast.success(`Sheet ready with ${words.length} word${words.length === 1 ? '' : 's'}.`)
  }, [words.length])

  const handleCopy = useCallback(() => {
    if (!sheetLines) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(sheetLines)
  }, [sheetLines])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your words never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="vocab-words">Words (one per line)</Label>
        <Textarea
          id="vocab-words"
          placeholder="apple\nbanana\ncherry"
          value={wordsText}
          onChange={(e) => setWordsText(e.target.value)}
          className="min-h-32"
        />
        <TwoStepClear
          question="Clear all words?"
          onErase={() => setWordsText('')}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="difficulty-select">Difficulty</Label>
        <Select value={settings.difficulty} onValueChange={(v) => set({ difficulty: v })}>
          <SelectTrigger id="difficulty-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Pick a difficulty" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="easy">Easy</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="hard">Hard</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={handleGenerate} className="min-h-11 w-full sm:w-auto">
        Generate Drill Sheet
      </Button>

      {sheetLines && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-medium">Preview</h3>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              Copy Text
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => window.print()}>
              Print / Save PDF
            </Button>
          </div>
          <pre className="whitespace-pre-wrap rounded-md border bg-background p-4 text-sm leading-6">
            {sheetLines}
          </pre>
        </div>
      )}
    </div>
  )
}
