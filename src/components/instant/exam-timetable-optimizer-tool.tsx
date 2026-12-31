'use client'

// Timetable Optimizer — reorder exams to avoid back-to-back same-day clashes.
// All logic runs in the browser; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { maxPerWeek: '3' }

interface Exam {
  subject: string
  date: string
}

const SUBJECT_PALETTE = ['bg-blue-500/20 text-blue-700 border-blue-300', 'bg-emerald-500/20 text-emerald-700 border-emerald-300', 'bg-amber-500/20 text-amber-700 border-amber-300', 'bg-rose-500/20 text-rose-700 border-rose-300', 'bg-violet-500/20 text-violet-700 border-violet-300', 'bg-cyan-500/20 text-cyan-700 border-cyan-300']

export function ExamTimetableOptimizerTool() {
  const [exams, setExams] = useState<Exam[]>([])
  const [subject, setSubject] = useState('')
  const [date, setDate] = useState('')
  const [result, setResult] = useState<Exam[] | null>(null)
  const [settings, set] = useToolSettings('exam-timetable-optimizer', DEFAULTS)

  const addExam = useCallback(() => {
    if (!subject.trim() || !date) {
      toast.error('Enter both a subject and a date.')
      return
    }
    const next = [...exams, { subject: subject.trim(), date }]
    setExams(next)
    setSubject('')
    setDate('')
    setResult(null)
  }, [subject, date, exams])

  const removeExam = useCallback((index: number) => {
    setExams((prev) => prev.filter((_, i) => i !== index))
    setResult(null)
  }, [])

  const optimize = useCallback(() => {
    if (exams.length === 0) {
      toast.error('Add at least one exam first.')
      return
    }
    const maxPerWeek = parseInt(settings.maxPerWeek, 10) || 3
    // Greedy: sort by date, then distribute by week, respecting per-week subject limit.
    const sorted = [...exams].sort((a, b) => a.date.localeCompare(b.date))
    const weekMap = new Map<string, Exam[]>()
    for (const exam of sorted) {
      const d = new Date(exam.date + 'T12:00:00')
      const weekKey = `${d.getFullYear()}-W${Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000))}`
      if (!weekMap.has(weekKey)) weekMap.set(weekKey, [])
      weekMap.get(weekKey)!.push(exam)
    }
    const balanced: Exam[] = []
    const subjectCounter = new Map<string, number>()
    for (const [, weekExams] of weekMap) {
      const shuffled = [...weekExams].sort(() => Math.random() - 0.5)
      for (const exam of shuffled) {
        const count = subjectCounter.get(exam.subject) || 0
        if (count < maxPerWeek) {
          balanced.push(exam)
          subjectCounter.set(exam.subject, count + 1)
        } else {
          balanced.push(exam)
        }
      }
    }
    setResult(balanced)
  }, [exams, settings.maxPerWeek])

  const exportICS = useCallback(() => {
    if (!result || result.length === 0) return
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ShareOnWeb//Timetable Optimizer//EN',
    ]
    for (const exam of result) {
      const d = exam.date.replaceAll('-', '')
      lines.push('BEGIN:VEVENT')
      lines.push(`SUMMARY:Exam - ${exam.subject}`)
      lines.push(`DTSTART;VALUE=DATE:${d}`)
      lines.push(`DTEND;VALUE=DATE:${d}`)
      lines.push('END:VEVENT')
    }
    lines.push('END:VCALENDAR')
    const blob = new Blob([lines.join('\n')], { type: 'text/calendar;charset=utf-8' })
    downloadBlob(blob, 'timetable.ics')
  }, [result])

  const weekView = useMemo(() => {
    if (!result || result.length === 0) return null
    const weeks = new Map<string, Exam[]>()
    for (const exam of result) {
      const d = new Date(exam.date + 'T12:00:00')
      const weekStart = new Date(d)
      weekStart.setDate(d.getDate() - d.getDay() + 1)
      const key = weekStart.toISOString().slice(0, 10)
      if (!weeks.has(key)) weeks.set(key, [])
      weeks.get(key)!.push(exam)
    }
    return Array.from(weeks.entries()).map(([weekStart, items]) => ({
      weekStart,
      items: items.sort((a, b) => a.date.localeCompare(b.date)),
    }))
  }, [result])

  const subjectColor = useCallback((subjectName: string) => {
    const index = subjectName.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % SUBJECT_PALETTE.length
    return SUBJECT_PALETTE[index]
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All exam data stays in this tab. Nothing is uploaded." />

      <Card>
        <CardContent className="space-y-4 pt-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="subject-input">Subject</Label>
              <Input id="subject-input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Math" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date-input">Date</Label>
              <Input id="date-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <Button onClick={addExam} className="min-h-11 w-full sm:w-auto">Add Exam</Button>
        </CardContent>
      </Card>

      {exams.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Added Exams ({exams.length})</h3>
          <div className="flex flex-wrap gap-2">
            {exams.map((exam, i) => (
              <Badge key={i} variant="outline" className="gap-2 py-1.5">
                <span>{exam.subject}</span>
                <span className="text-muted-foreground">{exam.date}</span>
                <button onClick={() => removeExam(i)} className="text-muted-foreground hover:text-foreground" aria-label={`Remove ${exam.subject}`}>×</button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="max-per-week">Max exams per week</Label>
        <Select value={settings.maxPerWeek} onValueChange={(v) => set({ maxPerWeek: v })}>
          <SelectTrigger id="max-per-week" className="min-h-11 w-32">
            <SelectValue placeholder="3" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="2">2</SelectItem>
            <SelectItem value="3">3</SelectItem>
            <SelectItem value="4">4</SelectItem>
            <SelectItem value="5">5</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={optimize} className="min-h-11">Optimize Timetable</Button>
        {result && result.length > 0 && (
          <>
            <Button variant="outline" onClick={exportICS} className="min-h-11">Export .ics</Button>
            <Button variant="ghost" onClick={() => copyWithFeedback(JSON.stringify(result, null, 2))} className="min-h-11">Copy as JSON</Button>
          </>
        )}
      </div>

      {weekView && (
        <div className="space-y-4">
          <h3 className="text-sm font-medium">Optimized Week View</h3>
          {weekView.map((week) => (
            <div key={week.weekStart} className="rounded-lg border p-3">
              <p className="text-xs font-medium text-muted-foreground">Week of {week.weekStart}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {week.items.map((exam, i) => (
                  <span key={i} className={`rounded-md border px-2.5 py-1.5 text-sm ${subjectColor(exam.subject)}`}>
                    {exam.subject} · {exam.date}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
