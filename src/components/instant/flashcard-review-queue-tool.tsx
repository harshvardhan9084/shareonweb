'use client'

// Flashcard Review Queue — builds a deck from CSV or typed cards, runs spaced
// repetition (1/3/7/14/30 days) entirely in localStorage, and exports a study
// schedule table or a CSV of cards due today.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { interval: 1, deck: '' }

const MIN_INTERVALS = [1, 3, 7, 14, 30]

interface Card {
  front: string
  back: string
  interval: number
  due: string
  lastResult?: string
}

function parseCards(text: string): { cards: Card[]; skipped: number } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0)
  let skipped = 0
  const cards: Card[] = []
  const today = new Date().toISOString().slice(0, 10)
  for (const line of lines) {
    const idx = line.indexOf(',')
    if (idx === -1) continue
    const front = line.slice(0, idx).trim()
    const back = line.slice(idx + 1).trim()
    if (!front) {
      skipped++
      continue
    }
    cards.push({ front, back: back || '(no back)', interval: 1, due: today })
  }
  return { cards, skipped }
}

function nextDue(interval: number): string {
  const d = new Date()
  d.setDate(d.getDate() + interval)
  return d.toISOString().slice(0, 10)
}

function toCSV(cards: Card[]): string {
  const esc = (s: string) => '"' + s.replace(/"/g, '""') + '"'
  return ['front,back,interval,next_review'].concat(
    cards.map((c) => [esc(c.front), esc(c.back), String(c.interval), esc(c.due)].join(','))
  ).join('\n')
}

const STORAGE_KEY = 'kontivo-flashcard-review-queue-v1'

/** Read the key back, the house way: validate every field, drop what
 *  doesn't. A card needs front text and a real YYYY-MM-DD due date;
 *  intervals clamp to the 1 to 30 day range the grading logic uses, and
 *  a lastResult that is neither remembered nor forgot is dropped. Anything
 *  structurally off returns null and the deck starts empty. */
function loadStored(): Card[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const list: unknown[] = parsed
    const cards: Card[] = []
    for (const e of list) {
      if (typeof e !== 'object' || e === null || Array.isArray(e)) continue
      const r = e as Record<string, unknown>
      const front = typeof r.front === 'string' ? r.front.slice(0, 200) : ''
      const due = typeof r.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.due) && !Number.isNaN(new Date(r.due).getTime()) ? r.due : ''
      if (front === '' || due === '') continue
      const card: Card = {
        front,
        back: typeof r.back === 'string' ? r.back.slice(0, 2000) : '(no back)',
        interval: typeof r.interval === 'number' && Number.isFinite(r.interval) ? Math.min(30, Math.max(1, Math.round(r.interval))) : 1,
        due,
      }
      if (r.lastResult === 'remembered' || r.lastResult === 'forgot') {
        card.lastResult = r.lastResult
      }
      cards.push(card)
    }
    return cards
  } catch {
    return null
  }
}

export function FlashcardReviewQueueTool() {
  const [settings, set] = useToolSettings('flashcard-review-queue', DEFAULTS)
  const [cards, setCards] = useState<Card[]>([])
  const [input, setInput] = useState('')
  const [revealed, setRevealed] = useState<number | null>(null)
  const [loaded, setLoaded] = useState(false)
  // Armed by clearAll: the save effect skips one round so the wiped key
  // stays dead instead of being rewritten with an empty deck.
  const skipSaveRef = useRef(false)

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setCards(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cards))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [cards, loaded])

  const dueToday = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10)
    return cards.filter((c) => c.due <= today)
  }, [cards])

  const build = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some cards first.')
      return
    }
    const { cards: parsed, skipped } = parseCards(input)
    if (parsed.length === 0) {
      toast.error('No valid cards found. Use front,back per line.')
      return
    }
    setCards(parsed)
    setRevealed(null)
    set({ deck: input })
    if (skipped > 0) toast.warning(`Skipped ${skipped} line(s) with blank front.`)
    else toast.success(`Deck built with ${parsed.length} cards.`)
  }, [input, set])

  const grade = useCallback((index: number, remembered: boolean) => {
    setCards((prev) => prev.map((c, i) => {
      if (i !== index) return c
      const interval = remembered ? Math.min(c.interval * 2, 30) : 1
      return { ...c, interval, due: nextDue(interval), lastResult: remembered ? 'remembered' : 'forgot' }
    }))
    setRevealed(null)
    toast.success(remembered ? 'Great — next review scheduled.' : 'Got it — you\'ll see it sooner.')
  }, [])

  const exportSchedule = useCallback(() => {
    if (cards.length === 0) {
      toast.error('Build a deck first.')
      return
    }
    const blob = new Blob([toCSV(cards)], { type: 'text/csv' })
    downloadBlob(blob, 'flashcard-schedule.csv')
    toast.success('Schedule CSV downloaded.')
  }, [cards])

  const exportDue = useCallback(() => {
    if (dueToday.length === 0) {
      toast.error('Nothing is due today.')
      return
    }
    const blob = new Blob([toCSV(dueToday)], { type: 'text/csv' })
    downloadBlob(blob, 'due-today.csv')
    toast.success('Due-today CSV downloaded.')
  }, [dueToday])

  const clearAll = useCallback(() => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the in-memory deck still clears */
    }
    setCards([])
    setInput('')
    setRevealed(null)
    set({ deck: '', interval: 1 })
    toast.success('Deck cleared.')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your deck and progress are stored only in your browser's localStorage." />
      <div className="space-y-2">
        <Label htmlFor="deck-input">Paste CSV or type cards (front,back per line)</Label>
        <Textarea
          id="deck-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="apple, a fruit that grows on trees\ncat, a small furry pet"
          className="min-h-28"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={build} className="min-h-11">Build deck</Button>
        <TwoStepClear
          question="Clear all cards?"
          onErase={clearAll}
        />
        <Button variant="outline" onClick={exportSchedule} className="min-h-11">Export schedule</Button>
        <Button variant="outline" onClick={exportDue} className="min-h-11">Export due today</Button>
      </div>
      <div className="flex items-center gap-2">
        <Label htmlFor="interval-select">New card interval</Label>
        <Select value={String(settings.interval)} onValueChange={(v) => set({ interval: Number(v) })}>
          <SelectTrigger id="interval-select" className="min-h-11 w-28">
            <span>{settings.interval} days</span>
          </SelectTrigger>
          <SelectContent>
            {MIN_INTERVALS.map((n) => (
              <SelectItem key={n} value={String(n)}>{n} days</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="secondary">{dueToday.length} due today</Badge>
        <Badge variant="outline">{cards.length} total cards</Badge>
      </div>
      {cards.length === 0 ? (
        <p className="text-sm text-muted-foreground">Your deck is empty. Paste cards above to get started.</p>
      ) : (
        <div className="space-y-2">
          {cards.map((card, i) => (
            <div key={i} className="rounded-md border border-border p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{card.front}</p>
                  <p className="text-xs text-muted-foreground">due {card.due} · interval {card.interval}d</p>
                </div>
                {card.lastResult && (
                  <Badge variant={card.lastResult === 'remembered' ? 'default' : 'destructive'}>
                    {card.lastResult}
                  </Badge>
                )}
              </div>
              {revealed === i && (
                <div className="mt-2 rounded bg-background p-2 text-sm">{card.back}</div>
              )}
              <div className="mt-2 flex gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => setRevealed(revealed === i ? null : i)}>
                  {revealed === i ? 'Hide' : 'Reveal'}
                </Button>
                {revealed === i && (
                  <>
                    <Button size="sm" className="min-h-11" onClick={() => grade(i, true)}>Remembered</Button>
                    <Button size="sm" variant="destructive" className="min-h-11" onClick={() => grade(i, false)}>Forgot</Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
