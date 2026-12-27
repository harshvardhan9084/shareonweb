'use client'

// Flashcard Optimizer — schedules flashcards using SM-2 spaced repetition.
// Everything runs on this device; no data leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, safeFilename, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { horizon: 'week' as 'today' | 'tomorrow' | 'week' }

type Card = {
  term: string
  definition: string
  interval: number
  due: string
  ease: number
  incomplete: boolean
}

function parseDeck(text: string): Card[] {
  const map = new Map<string, Card>()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (!t) continue
    const idx = t.indexOf('::')
    if (idx === -1) continue
    const term = t.slice(0, idx).trim()
    const definition = t.slice(idx + 2).trim()
    if (!term) continue
    const existing = map.get(term.toLowerCase())
    if (existing) {
      if (!existing.definition && definition) existing.definition = definition
      existing.incomplete = !existing.definition
      continue
    }
    const due = new Date(today)
    map.set(term.toLowerCase(), {
      term,
      definition,
      interval: 0,
      due: due.toISOString().slice(0, 10),
      ease: 2.5,
      incomplete: !definition,
    })
  }
  return Array.from(map.values())
}

function schedule(card: Card, grade: 'again' | 'good' | 'easy'): Card {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const next = new Date(today)
  let interval = card.interval
  let ease = card.ease
  if (grade === 'again') {
    interval = 0
    ease = Math.max(1.3, ease - 0.2)
  } else if (grade === 'good') {
    interval = interval === 0 ? 1 : Math.round(interval * ease)
    ease = Math.max(1.3, ease + 0.05)
  } else {
    interval = interval === 0 ? 3 : Math.round(interval * ease * 1.3)
    ease = Math.max(1.3, ease + 0.15)
  }
  next.setDate(today.getDate() + interval)
  return { ...card, interval, ease, due: next.toISOString().slice(0, 10) }
}

function withinHorizon(due: string, horizon: string): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const d = new Date(due + 'T00:00:00')
  const diff = Math.floor((d.getTime() - today.getTime()) / 86400000)
  if (horizon === 'today') return diff === 0
  if (horizon === 'tomorrow') return diff === 1
  return diff >= 0 && diff <= 7
}

export function FlashcardOptimizerTool() {
  const [text, setText] = useState('')
  const [deck, setDeck] = useState<Card[]>([])
  const [hasRun, setHasRun] = useState(false)
  const [settings, set] = useToolSettings('flashcard-optimizer', DEFAULTS)

  const cards = useMemo(() => deck.filter((c) => withinHorizon(c.due, settings.horizon)), [deck, settings.horizon])

  const run = useCallback(() => {
    const parsed = parseDeck(text)
    if (parsed.length === 0) {
      toast.error('No valid lines found. Use Term :: Definition format.')
      return
    }
    setDeck(parsed)
    setHasRun(true)
    const incomplete = parsed.filter((c) => c.incomplete).length
    if (incomplete) toast.warning(`${incomplete} card(s) missing a definition.`)
    else toast.success(`Loaded ${parsed.length} card(s).`)
  }, [text])

  const rate = useCallback((term: string, grade: 'again' | 'good' | 'easy') => {
    setDeck((prev) => prev.map((c) => (c.term === term ? schedule(c, grade) : c)))
  }, [])

  const exportJson = useCallback(() => {
    if (!deck.length) {
      toast.error('Nothing to export yet.')
      return
    }
    const blob = new Blob([JSON.stringify(deck, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename('flashcards.json', 'flashcards.json'))
  }, [deck])

  const exportCsv = useCallback(() => {
    if (!deck.length) {
      toast.error('Nothing to export yet.')
      return
    }
    const header = 'term,definition,interval,ease,due,incomplete\n'
    const rows = deck.map((c) => [c.term, c.definition, c.interval, c.ease, c.due, c.incomplete].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('flashcards.csv', 'flashcards.csv'))
  }, [deck])

  const clear = useCallback(() => {
    setText('')
    setDeck([])
    setHasRun(false)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your flashcards and schedule are processed locally in this tab and never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="deck-input">Terms and definitions (Term :: Definition per line)</Label>
        <Textarea
          id="deck-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Photosynthesis :: The process by which plants convert light into energy"
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Load deck</Button>
        <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(text)}>Copy input</Button>
        <Button variant="outline" className="min-h-11" onClick={clear}>Clear</Button>
      </div>
      {hasRun && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Label htmlFor="horizon-select">Show due</Label>
            <Select value={settings.horizon} onValueChange={(v) => set({ horizon: v as 'today' | 'tomorrow' | 'week' })}>
              <SelectTrigger id="horizon-select" className="w-40 min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="tomorrow">Tomorrow</SelectItem>
                <SelectItem value="week">Next week</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" size="sm" className="min-h-11" onClick={exportJson}>Export JSON</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={exportCsv}>Export CSV</Button>
            </div>
          </div>
          {cards.length === 0 ? (
            <p className="text-sm text-muted-foreground">No cards due in this window.</p>
          ) : (
            <div className="space-y-2">
              {cards.map((c) => (
                <Card key={c.term} className="border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      {c.term}
                      {c.incomplete && <Badge variant="outline" className="text-xs">Incomplete</Badge>}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm">{c.definition || 'No definition provided.'}</p>
                    <p className="text-xs text-muted-foreground">Interval: {c.interval} day(s) · Due: {c.due}</p>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={() => rate(c.term, 'again')}>Again</Button>
                      <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={() => rate(c.term, 'good')}>Good</Button>
                      <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={() => rate(c.term, 'easy')}>Easy</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
