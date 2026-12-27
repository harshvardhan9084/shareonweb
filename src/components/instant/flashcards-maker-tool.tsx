'use client'

// Flashcard Maker — turn pasted notes into a Q/A flashcard CSV.
// All parsing and CSV generation happens in the browser. No data is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { title: 'My Flashcards' }

type Card = { question: string; answer: string }

function parseCards(text: string): Card[] {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)
  const cards: Card[] = []
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)
    if (lines.length >= 2) {
      cards.push({ question: lines[0], answer: lines.slice(1).join(' ') })
    } else if (lines.length === 1) {
      cards.push({ question: lines[0], answer: '' })
    }
  }
  return cards
}

function toCsv(cards: Card[]): string {
  const escape = (s: string) => `"${s.replace(/"/g, '""')}"`
  const rows = cards.map((c) => `${escape(c.question)},${escape(c.answer)}`)
  return 'Question,Answer\n' + rows.join('\n')
}

export function FlashcardsMakerTool() {
  const [notes, setNotes] = useState('')
  const [cards, setCards] = useState<Card[]>([])
  const [settings, set] = useToolSettings('flashcards-maker', DEFAULTS)

  const run = useCallback(() => {
    const parsed = parseCards(notes)
    if (parsed.length === 0) {
      toast.error('Paste some notes with at least one question/answer pair.')
      setCards([])
      return
    }
    setCards(parsed)
    toast.success(`Parsed ${parsed.length} flashcard${parsed.length > 1 ? 's' : ''}.`)
  }, [notes])

  const csvBlob = useCallback(() => {
    const csv = toCsv(cards)
    return new Blob([csv], { type: 'text/csv;charset=utf-8' })
  }, [cards])

  const handleDownload = useCallback(() => {
    if (cards.length === 0) return
    const blob = csvBlob()
    const filename = safeFilename(settings.title, 'flashcards') + '.csv'
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV downloaded.')
  }, [cards, csvBlob, settings.title])

  const clearAll = useCallback(() => {
    setNotes('')
    setCards([])
    set({ title: DEFAULTS.title })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your notes never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="flashcard-title">Set title</Label>
        <Input
          id="flashcard-title"
          value={settings.title}
          onChange={(e) => set({ title: e.target.value })}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="flashcard-notes">Your notes</Label>
        <Textarea
          id="flashcard-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Paste notes here. Separate each question and answer with a blank line."
          className="min-h-44 font-mono text-sm"
        />
        <p className="text-sm text-muted-foreground">
          One card per blank line — first line is the question, the rest is the answer.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          Make Flashcards
        </Button>
        <TwoStepClear
          question="Clear all flashcards and notes?"
          onErase={clearAll}
        />
      </div>
      {cards.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium">Preview ({cards.length} cards)</h3>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              Download CSV
            </Button>
          </div>
          <div className="max-h-72 space-y-2 overflow-y-auto rounded-md border border-border p-3">
            {cards.map((card, i) => (
              <div key={i} className="rounded-md bg-muted p-3">
                <p className="text-sm font-semibold">{card.question}</p>
                {card.answer && (
                  <p className="mt-1 text-sm text-muted-foreground">{card.answer}</p>
                )}
              </div>
            ))}
          </div>
          <DownloadAllButton files={[{ name: safeFilename(settings.title, 'flashcards') + '.csv', blob: csvBlob() }]} archiveName="flashcards.zip" />
        </div>
      )}
    </div>
  )
}