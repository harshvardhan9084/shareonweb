'use client'

// Flashcard Scheduler — compute next review dates from a pasted log and
// update intervals with a spaced-repetition button. All parsing, date math,
// and CSV export happen locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { }

interface Card {
  id: string
  last: Date
  interval: number
  next: Date
  due: boolean
}

function parseDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim())
  if (!m) return null
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
  return isNaN(d.getTime()) ? null : d
}

function toYMD(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d)
  r.setUTCDate(r.getUTCDate() + n)
  return r
}

function isDue(next: Date): boolean {
  const today = new Date()
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return next.getTime() <= t
}

export function FlashcardReviewSchedulerTool() {
  const [text, setText] = useState('')
  const [cards, setCards] = useState<Card[]>([])
  const [settings, set] = useToolSettings('flashcard-review-scheduler', DEFAULTS)

  const parse = useCallback(() => {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    if (!lines.length) {
      toast.error('Paste at least one line first.')
      return
    }
    const parsed: Card[] = []
    let bad = 0
    for (const line of lines) {
      const parts = line.split(',').map(p => p.trim())
      if (parts.length !== 3) { bad++; continue }
      const [id, dateStr, intervalStr] = parts
      if (!id || !dateStr || !intervalStr) { bad++; continue }
      const last = parseDate(dateStr)
      const interval = Number(intervalStr)
      if (!last || !Number.isFinite(interval) || interval < 0) { bad++; continue }
      const next = addDays(last, Math.round(interval))
      parsed.push({ id, last, interval: Math.round(interval), next, due: isDue(next) })
    }
    if (!parsed.length) {
      toast.error('No valid lines found. Use ID,YYYY-MM-DD,interval_days.')
      return
    }
    setCards(parsed)
    if (bad) toast.warning(`${bad} line(s) skipped due to invalid format.`)
    else toast.success(`Parsed ${parsed.length} card(s).`)
  }, [text])

  const mark = useCallback((index: number, grade: 'again' | 'good' | 'easy') => {
    setCards(prev => prev.map((c, i) => {
      if (i !== index) return c
      const interval = grade === 'again' ? 1 : grade === 'good' ? c.interval * 2 : c.interval * 3
      const next = addDays(new Date(), interval)
      return { ...c, interval, next, due: isDue(next) }
    }))
    const label = grade === 'again' ? 'Again (interval=1)' : grade === 'good' ? 'Good (interval x2)' : 'Easy (interval x3)'
    toast.success(`${label} applied.`)
  }, [])

  const download = useCallback(() => {
    if (!cards.length) {
      toast.error('Nothing to download yet.')
      return
    }
    const header = 'id,last_reviewed,interval_days,next_review,due_status\n'
    const rows = cards.map(c =>
      `${c.id},${toYMD(c.last)},${c.interval},${toYMD(c.next)},${c.due ? 'due' : 'upcoming'}`
    ).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'flashcard-schedule.csv')
  }, [cards])

  const csvText = useMemo(() => {
    if (!cards.length) return ''
    const header = 'id,last_reviewed,interval_days,next_review,due_status\n'
    return header + cards.map(c =>
      `${c.id},${toYMD(c.last)},${c.interval},${toYMD(c.next)},${c.due ? 'due' : 'upcoming'}`
    ).join('\n')
  }, [cards])

  const dueCount = useMemo(() => cards.filter(c => c.due).length, [cards])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All parsing and date math happen on this device. No data is ever sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="flashcards-input">Flashcard log (one per line: ID,YYYY-MM-DD,interval_days)</Label>
        <Textarea
          id="flashcards-input"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="math-101,2025-01-01,3"
          rows={5}
          className="min-h-11 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={parse} className="min-h-11">Parse schedule</Button>
        <TwoStepClear
          question="Clear all cards and input?"
          onErase={() => { setText(''); setCards([]) }}
        />
      </div>
      {dueCount > 0 && (
        <p className="text-sm text-muted-foreground">
          {dueCount} card(s) due today or overdue.
        </p>
      )}
      {cards.length > 0 && (
        <div className="space-y-3">
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-3 py-2 text-left font-medium">ID</th>
                  <th className="px-3 py-2 text-left font-medium">Last</th>
                  <th className="px-3 py-2 text-left font-medium">Interval</th>
                  <th className="px-3 py-2 text-left font-medium">Next</th>
                  <th className="px-3 py-2 text-left font-medium">Status</th>
                  <th className="px-3 py-2 text-left font-medium">Mark</th>
                </tr>
              </thead>
              <tbody>
                {cards.map((c, i) => (
                  <tr key={c.id + i} className="border-b last:border-0">
                    <td className="px-3 py-2 font-mono">{c.id}</td>
                    <td className="px-3 py-2">{toYMD(c.last)}</td>
                    <td className="px-3 py-2">{c.interval}</td>
                    <td className="px-3 py-2">{toYMD(c.next)}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${c.due ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
                        {c.due ? 'due' : 'upcoming'}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-1">
                        <Button variant="outline" size="sm" className="min-h-11" onClick={() => mark(i, 'again')}>Again</Button>
                        <Button variant="outline" size="sm" className="min-h-11" onClick={() => mark(i, 'good')}>Good</Button>
                        <Button variant="outline" size="sm" className="min-h-11" onClick={() => mark(i, 'easy')}>Easy</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={download} className="min-h-11">Download CSV</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(csvText)}>Copy CSV</Button>
          </div>
        </div>
      )}
    </div>
  )
}
