'use client'

// Flashcard Maker — converts pasted notes into Q/A flashcard pairs and
// exports them as CSV. All processing happens locally in the browser.

import { useCallback, useState } from 'react'
import { BookOpen, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Card {
  q: string
  a: string
}

function parseNotes(text: string): Card[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const cards: Card[] = []
  for (let i = 0; i < lines.length; i += 2) {
    if (i + 1 < lines.length) {
      cards.push({ q: lines[i], a: lines[i + 1] })
    } else {
      cards.push({ q: lines[i], a: '' })
    }
  }
  return cards
}

function toCSV(cards: Card[]): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
  const header = 'Question,Answer\n'
  return header + cards.map((c) => `${esc(c.q)},${esc(c.a)}`).join('\n')
}

export function FlashcardsMakerTool() {
  const [notes, setNotes] = useState('')
  const [cards, setCards] = useState<Card[]>([])
  const [q, setQ] = useState('')
  const [a, setA] = useState('')
  const [settings, setSettings] = useToolSettings('flashcards-maker', { autoSplit: true })

  const splitNotes = useCallback(() => {
    if (!notes.trim()) {
      toast.error('Paste some notes first.')
      return
    }
    const parsed = parseNotes(notes)
    if (parsed.length === 0) {
      toast.error('Could not find any lines to split.')
      return
    }
    setCards((prev) => [...prev, ...parsed])
    setNotes('')
    toast.success(`Added ${parsed.length} card${parsed.length === 1 ? '' : 's'}.`)
  }, [notes])

  const addCard = useCallback(() => {
    if (!q.trim() || !a.trim()) {
      toast.error('Fill in both question and answer.')
      return
    }
    setCards((prev) => [...prev, { q: q.trim(), a: a.trim() }])
    setQ('')
    setA('')
  }, [q, a])

  const removeCard = useCallback((index: number) => {
    setCards((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const exportCSV = useCallback(() => {
    if (cards.length === 0) {
      toast.error('No cards to export yet.')
      return
    }
    const csv = toCSV(cards)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('flashcards.csv'))
    toast.success('CSV downloaded.')
  }, [cards])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Flashcard Maker runs entirely in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="notes">Paste your notes (alternating lines: question, answer)</Label>
        <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Question 1\nAnswer 1\nQuestion 2\nAnswer 2" className="min-h-28" />
        <Button onClick={splitNotes} className="min-h-11 w-full sm:w-auto">Split into cards</Button>
      </div>
      <div className="flex items-center gap-2">
        <div className="h-px flex-1 bg-border" />
        <span className="text-sm text-muted-foreground">or add manually</span>
        <div className="h-px flex-1 bg-border" />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="q">Question</Label>
          <Input id="q" value={q} onChange={(e) => setQ(e.target.value)} className="min-h-11" placeholder="What is X?" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="a">Answer</Label>
          <Input id="a" value={a} onChange={(e) => setA(e.target.value)} className="min-h-11" placeholder="Because Y." />
        </div>
      </div>
      <Button onClick={addCard} variant="outline" className="min-h-11 w-full sm:w-auto">
        <Plus className="mr-2 h-4 w-4" /> Add card
      </Button>
      {cards.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Your deck ({cards.length} cards)</h3>
            <Button onClick={exportCSV} className="min-h-11" size="sm">
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
          </div>
          <div className="max-h-72 space-y-2 overflow-y-auto rounded-md border bg-background p-3">
            {cards.map((card, i) => (
              <div key={i} className="flex items-start gap-2 rounded-md border p-2">
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium">{card.q}</p>
                  <p className="text-sm text-muted-foreground">{card.a}</p>
                </div>
                <Button variant="ghost" size="sm" className="min-h-11 shrink-0" onClick={() => removeCard(i)} aria-label={`Remove card ${i + 1}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
