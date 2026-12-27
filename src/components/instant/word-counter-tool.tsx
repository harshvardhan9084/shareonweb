'use client'

// Word Counter — live word, character, sentence, and paragraph counts.
// All counting happens in the browser with plain string and regex logic.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { liveCount: true }

export function WordCounterTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('word-counter', DEFAULTS)

  const counts = useMemo(() => {
    const trimmed = text.trim()
    const words = trimmed ? trimmed.split(/\s+/).length : 0
    const chars = text.length
    const sentences = trimmed ? (trimmed.match(/[^.!?]+[.!?]+/g) || []).length : 0
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0
    return { words, chars, sentences, paragraphs }
  }, [text])

  const summary = `Words: ${counts.words}\nCharacters: ${counts.chars}\nSentences: ${counts.sentences}\nParagraphs: ${counts.paragraphs}`

  const copySummary = useCallback(async () => {
    if (!text.trim()) {
      toast.error('Add some text first.')
      return
    }
    const ok = await copyWithFeedback(summary)
    if (ok) toast.success('Summary copied.')
  }, [summary, text])

  const clear = useCallback(() => {
    setText('')
    toast.success('Text cleared.')
  }, [])

  const statCards = [
    { label: 'Words', value: counts.words },
    { label: 'Characters', value: counts.chars },
    { label: 'Sentences', value: counts.sentences },
    { label: 'Paragraphs', value: counts.paragraphs },
  ]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="word-counter-input">Your text</Label>
        <Textarea
          id="word-counter-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste your text here…"
          className="min-h-44 resize-y"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.label} className="border-border">
            <CardContent className="flex flex-col items-center gap-1 p-4">
              <span className="text-2xl font-bold tabular-nums">{card.value}</span>
              <span className="text-xs text-muted-foreground">{card.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={copySummary}>
          Copy summary
        </Button>
        <TwoStepClear
          question="Clear all text?"
          onErase={clear}
        />
      </div>
    </div>
  )
}