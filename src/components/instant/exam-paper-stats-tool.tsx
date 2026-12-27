'use client'

// Exam Paper Stats — paste an exam paper with marks per question and get
// total, average, median, mode, highest, lowest and a distribution chart.
// Everything is computed in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { sortBy: 'question' }

type ParsedQ = { question: string; marks: number }

function parseInput(text: string): ParsedQ[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const out: ParsedQ[] = []
  for (const line of lines) {
    const m1 = line.match(/Q(\d+)\s*\(\s*(\d+(?:\.\d+)?)\s*\)/i)
    if (m1) {
      out.push({ question: `Q${m1[1]}`, marks: parseFloat(m1[2]) || 0 })
      continue
    }
    const parts = line.split(',').map((p) => p.trim())
    if (parts.length === 2) {
      const q = parts[0] || 'Question'
      const m = parseFloat(parts[1])
      out.push({ question: q, marks: isNaN(m) ? 0 : m })
    } else {
      const words = line.split(/\s+/)
      const last = words[words.length - 1]
      const m = parseFloat(last)
      if (!isNaN(m)) {
        out.push({ question: words.slice(0, -1).join(' ') || `Q${out.length + 1}`, marks: m })
      } else {
        out.push({ question: line, marks: 0 })
      }
    }
  }
  return out
}

function computeStats(items: ParsedQ[]) {
  if (items.length === 0) return null
  const marks = items.map((i) => i.marks)
  const total = marks.reduce((a, b) => a + b, 0)
  const avg = total / marks.length
  const sorted = [...marks].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
  const freq = new Map<number, number>()
  for (const m of marks) freq.set(m, (freq.get(m) || 0) + 1)
  let mode = marks[0], maxFreq = 0
  for (const [m, f] of freq) {
    if (f > maxFreq) { mode = m; maxFreq = f }
  }
  const highest = Math.max(...marks)
  const lowest = Math.min(...marks)
  return { total, avg, median, mode, highest, lowest, items, marks, freq }
}

export function ExamPaperStatsTool() {
  const [text, setText] = useState('')
  const [settings] = useToolSettings('exam-paper-stats', DEFAULTS)

  const parsed = useMemo(() => parseInput(text), [text])
  const stats = useMemo(() => computeStats(parsed), [parsed])

  const maxMarks = stats ? Math.max(...stats.marks, 1) : 1

  const exportJSON = useCallback(() => {
    if (!stats) { toast.error('Paste an exam paper first.'); return }
    const payload = {
      total: stats.total,
      average: stats.avg,
      median: stats.median,
      mode: stats.mode,
      highest: stats.highest,
      lowest: stats.lowest,
      questions: stats.items.map((i) => ({ question: i.question, marks: i.marks }))
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    downloadBlob(blob, 'exam-paper-stats.json')
  }, [stats])

  const exportCSV = useCallback(() => {
    if (!stats) { toast.error('Paste an exam paper first.'); return }
    const rows = [
      ['Question', 'Marks'],
      ...stats.items.map((i) => [i.question, String(i.marks)])
    ]
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, 'exam-paper-stats.csv')
  }, [stats])

  const copySummary = useCallback(() => {
    if (!stats) { toast.error('Paste an exam paper first.'); return }
    const summary = `Total: ${stats.total}\nAverage: ${stats.avg.toFixed(2)}\nMedian: ${stats.median}\nMode: ${stats.mode}\nHighest: ${stats.highest}\nLowest: ${stats.lowest}`
    copyWithFeedback(summary)
  }, [stats])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your exam paper never leaves your device." />
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="exam-input">Exam Paper</Label>
          <TwoStepClear
            question="Clear the exam paper?"
            onErase={() => setText('')}
          />
        </div>
        <Textarea
          id="exam-input"
          className="min-h-32 font-mono text-sm"
          placeholder="Q1(5), Q2(10), Q3(5)... or Question, Marks rows"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Formats: Q1(5) or &quot;Question, Marks&quot; per line.</p>
      </div>

      {!stats && text.trim() && (
        <div className="rounded-md border border-border bg-background p-3 text-sm text-muted-foreground">
          No questions found. Check the format and try again.
        </div>
      )}

      {stats && (
        <>
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Badge variant="secondary" className="justify-between min-h-11 px-3 text-sm">
                  <span className="text-muted-foreground">Total</span> <span className="font-semibold">{stats.total}</span>
                </Badge>
                <Badge variant="secondary" className="justify-between min-h-11 px-3 text-sm">
                  <span className="text-muted-foreground">Average</span> <span className="font-semibold">{stats.avg.toFixed(2)}</span>
                </Badge>
                <Badge variant="secondary" className="justify-between min-h-11 px-3 text-sm">
                  <span className="text-muted-foreground">Median</span> <span className="font-semibold">{stats.median}</span>
                </Badge>
                <Badge variant="secondary" className="justify-between min-h-11 px-3 text-sm">
                  <span className="text-muted-foreground">Mode</span> <span className="font-semibold">{stats.mode}</span>
                </Badge>
                <Badge variant="secondary" className="justify-between min-h-11 px-3 text-sm">
                  <span className="text-muted-foreground">Highest</span> <span className="font-semibold">{stats.highest}</span>
                </Badge>
                <Badge variant="secondary" className="justify-between min-h-11 px-3 text-sm">
                  <span className="text-muted-foreground">Lowest</span> <span className="font-semibold">{stats.lowest}</span>
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-4">
              <h3 className="text-sm font-medium">Distribution</h3>
              <div className="space-y-2">
                {stats.items.map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate pr-2">{item.question}</span>
                      <span className="font-medium">{item.marks}</span>
                    </div>
                    <Progress value={(item.marks / maxMarks) * 100} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Separator />

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={copySummary}>
              Copy Summary
            </Button>
            <Button variant="outline" className="min-h-11" onClick={exportJSON}>
              Download JSON
            </Button>
            <Button variant="outline" className="min-h-11" onClick={exportCSV}>
              Download CSV
            </Button>
          </div>
        </>
      )}

      {!text.trim() && (
        <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
          Paste your exam paper above to see live statistics.
        </div>
      )}
    </div>
  )
}