'use client'

// Exam Error Analyzer — parses a pasted error log, tallies errors by topic
// and question number, shows ranked tables with percentages, highlights topics
// above a threshold, and lets you download a CSV report. All processing runs
// in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, safeFilename, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { threshold: 50 }

interface ErrorEntry {
  question: string
  topic: string
}

interface Tally {
  key: string
  count: number
  pct: number
}

function parseLog(text: string): { entries: ErrorEntry[]; skipped: number } {
  const entries: ErrorEntry[] = []
  let skipped = 0
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const parts = trimmed.split(',').map((s) => s.trim())
    if (parts.length < 4 || !parts[0] || !parts[3]) {
      skipped++
      continue
    }
    entries.push({ question: parts[0], topic: parts[3] })
  }
  return { entries, skipped }
}

function tallyBy(entries: ErrorEntry[], keyFn: (e: ErrorEntry) => string): Tally[] {
  const map = new Map<string, number>()
  for (const e of entries) {
    const k = keyFn(e)
    map.set(k, (map.get(k) ?? 0) + 1)
  }
  const total = entries.length
  return Array.from(map.entries())
    .map(([key, count]) => ({ key, count, pct: total ? Math.round((count / total) * 100) : 0 }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
}

function toCsv(topics: Tally[], questions: Tally[]): string {
  const lines = ['Topic,Errors,Percentage']
  for (const t of topics) lines.push(`${t.key},${t.count},${t.pct}%`)
  lines.push('')
  lines.push('Question,Errors,Percentage')
  for (const q of questions) lines.push(`${q.key},${q.count},${q.pct}%`)
  return lines.join('\n')
}

export function ExamErrorLogAnalyzerTool() {
  const [log, setLog] = useState('')
  const [parsed, setParsed] = useState<{ entries: ErrorEntry[]; skipped: number } | null>(null)
  const [settings, set] = useToolSettings('exam-error-log-analyzer', DEFAULTS)

  const analyze = useCallback(() => {
    const result = parseLog(log)
    if (!result.entries.length) {
      setParsed(null)
      toast.error('No valid error lines found. Format: QuestionNumber,SelectedAnswer,CorrectAnswer,Topic')
      return
    }
    setParsed(result)
    if (result.skipped) {
      toast.info(`${result.skipped} line(s) skipped — missing fields.`)
    } else {
      toast.success(`Analyzed ${result.entries.length} error(s).`)
    }
  }, [log])

  const topics = useMemo(() => (parsed ? tallyBy(parsed.entries, (e) => e.topic) : []), [parsed])
  const questions = useMemo(() => (parsed ? tallyBy(parsed.entries, (e) => e.question) : []), [parsed])

  const downloadCsv = useCallback(() => {
    if (!parsed || !topics.length || !questions.length) return
    const csv = toCsv(topics, questions)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('exam-error-report.csv'))
  }, [parsed, topics, questions])

  const copyCsv = useCallback(async () => {
    if (!parsed || !topics.length || !questions.length) return
    await copyWithFeedback(toCsv(topics, questions))
  }, [parsed, topics, questions])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your error log is parsed in this tab and never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="exam-log">Error log</Label>
        <textarea
          id="exam-log"
          className="min-h-40 w-full rounded-md border bg-background p-3 text-sm"
          placeholder={'QuestionNumber,SelectedAnswer,CorrectAnswer,Topic\n1,B,C,Algebra\n2,A,D,Geometry'}
          value={log}
          onChange={(e) => setLog(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">One error per line. At least 4 comma-separated fields.</p>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="threshold-select">Highlight threshold</Label>
          <Select value={String(settings.threshold)} onValueChange={(v) => set({ threshold: Number(v) })}>
            <SelectTrigger id="threshold-select" className="min-h-11 w-40">
              <SelectValue placeholder="Threshold" />
            </SelectTrigger>
            <SelectContent>
              {[25, 50, 75].map((t) => (
                <SelectItem key={t} value={String(t)}>{t}%</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={analyze} className="min-h-11">Analyze</Button>
        <TwoStepClear
          question="Clear the log?"
          onErase={() => { setLog(''); setParsed(null) }}
        />
      </div>

      {parsed && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={downloadCsv}>
              Download CSV
            </Button>
            <Button variant="outline" className="min-h-11" onClick={copyCsv}>
              Copy CSV
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Topics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {topics.map((t) => (
                  <div key={t.key} className="flex items-center justify-between gap-2 rounded-md border p-2">
                    <span className="text-sm font-medium">{t.key}</span>
                    <span className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">{t.count} ({t.pct}%)</span>
                      {t.pct >= settings.threshold && (
                        <Badge variant="destructive">High</Badge>
                      )}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Questions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {questions.map((q) => (
                  <div key={q.key} className="flex items-center justify-between gap-2 rounded-md border p-2">
                    <span className="text-sm font-medium">Q{q.key}</span>
                    <span className="text-sm text-muted-foreground">{q.count} ({q.pct}%)</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}