'use client'

// Exam Timetable Planner — builds a day-by-day study plan from exam dates,
// times, and difficulty ratings. All logic runs in the browser; no data leaves
// this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { dailyHours: 4 }

interface ExamRow {
  subject: string
  date: string
  time: string
  difficulty: number
}

interface PlanDay {
  date: string
  sessions: { subject: string; minutes: number }[]
  hasTwoExams: boolean
}

function parseDate(dateStr: string, timeStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number)
  const [hh, mm] = (timeStr || '09:00').split(':').map(Number)
  return new Date(y, m - 1, d, hh, mm)
}

function formatDay(d: Date): string {
  return d.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })
}

function todayStr(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function ExamTimetablePlannerTool() {
  const [exams, setExams] = useState<ExamRow[]>([])
  const [subject, setSubject] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('09:00')
  const [difficulty, setDifficulty] = useState('3')
  const [settings, set] = useToolSettings('exam-timetable-planner', DEFAULTS)
  const [plan, setPlan] = useState<PlanDay[] | null>(null)

  const addExam = useCallback(() => {
    if (!subject.trim()) {
      toast.error('Enter a subject name.')
      return
    }
    if (!date) {
      toast.error('Pick an exam date.')
      return
    }
    if (date < todayStr()) {
      toast.error('Exam date is in the past.')
      return
    }
    setExams((prev) => [
      ...prev,
      { subject: subject.trim(), date, time: time || '09:00', difficulty: Number(difficulty) },
    ])
    setSubject('')
    setDate('')
    setTime('09:00')
    setDifficulty('3')
    setPlan(null)
  }, [subject, date, time, difficulty])

  const removeExam = useCallback((i: number) => {
    setExams((prev) => prev.filter((_, idx) => idx !== i))
    setPlan(null)
  }, [])

  const clearAll = useCallback(() => {
    setExams([])
    setPlan(null)
  }, [])

  const generatePlan = useCallback(() => {
    if (exams.length === 0) {
      toast.error('Add at least one exam first.')
      return
    }
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    const firstExam = exams
      .map((e) => parseDate(e.date, e.time))
      .reduce((a, b) => (b < a ? b : a))
    if (firstExam < now) {
      toast.error('All exam dates are in the past.')
      return
    }
    const days: PlanDay[] = []
    const cursor = new Date(now)
    while (cursor <= firstExam) {
      const dateKey = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`
      const dueExams = exams.filter((e) => e.date === dateKey)
      const hasTwoExams = dueExams.length >= 2
      const sessions: { subject: string; minutes: number }[] = []
      if (dueExams.length > 0) {
        const totalDiff = dueExams.reduce((s, e) => s + e.difficulty, 0)
        const totalMinutes = settings.dailyHours * 60 * 0.7
        for (const e of dueExams) {
          const minutes = Math.round((e.difficulty / totalDiff) * totalMinutes)
          sessions.push({ subject: e.subject, minutes })
        }
      } else {
        const remainingMs = firstExam.getTime() - cursor.getTime()
        const remainingDays = Math.max(1, Math.ceil(remainingMs / 86400000))
        const weight = (e: ExamRow) => e.difficulty * (1 + (remainingDays / (remainingDays + 10)))
        const totalWeight = exams.reduce((s, e) => s + weight(e), 0)
        const totalMinutes = settings.dailyHours * 60
        for (const e of exams) {
          const minutes = Math.round((weight(e) / totalWeight) * totalMinutes)
          if (minutes > 0) sessions.push({ subject: e.subject, minutes })
        }
      }
      days.push({ date: dateKey, sessions, hasTwoExams })
      cursor.setDate(cursor.getDate() + 1)
    }
    setPlan(days)
  }, [exams, settings.dailyHours])

  const planText = useMemo(() => {
    if (!plan) return ''
    return plan
      .map((d) => {
        const header = d.hasTwoExams ? `⚠️ ${formatDay(new Date(d.date + 'T00:00:00'))} (two exams!)` : formatDay(new Date(d.date + 'T00:00:00'))
        const lines = d.sessions.map((s) => `  - ${s.subject}: ${s.minutes} min`).join('\n')
        return `${header}\n${lines || '  - rest day'}`
      })
      .join('\n\n')
  }, [plan])

  const downloadPlan = useCallback(() => {
    if (!planText) {
      toast.error('Generate a plan first.')
      return
    }
    const blob = new Blob([planText], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'exam-study-plan.txt')
  }, [planText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your exam list and study plan are built in this tab and never leave your device." />

      <div className="space-y-3 rounded-lg border p-4">
        <h2 className="text-lg font-semibold">Add an exam</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="exam-subject">Subject</Label>
            <Input
              id="exam-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Calculus II"
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="exam-date">Date</Label>
            <Input id="exam-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="exam-time">Time</Label>
            <Input id="exam-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="exam-difficulty">Difficulty (1–5)</Label>
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger id="exam-difficulty" className="min-h-11 w-full">
                <span>{difficulty} / 5</span>
              </SelectTrigger>
            </Select>
          </div>
        </div>
        <Button onClick={addExam} className="min-h-11 w-full sm:w-auto">
          Add exam
        </Button>
      </div>

      {exams.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Added exams ({exams.length})</h3>
            <TwoStepClear
              question="Clear all exams?"
              onErase={clearAll}
              confirmLabel="Clear all"
              keepLabel="Cancel"
            />
          </div>
          <div className="space-y-2">
            {exams.map((e, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2 rounded-md border p-3">
                <span className="flex-1 font-medium">{e.subject}</span>
                <Badge variant="secondary">{formatDay(parseDate(e.date, e.time))}</Badge>
                <Badge variant="outline">Difficulty {e.difficulty}</Badge>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeExam(i)}>
                  Remove
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="daily-hours">Daily study hours: {settings.dailyHours}</Label>
        <Slider
          id="daily-hours"
          min={1}
          max={12}
          step={1}
          value={[settings.dailyHours]}
          onValueChange={(v) => set({ dailyHours: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={generatePlan} className="min-h-11 flex-1 sm:flex-none">
          Generate plan
        </Button>
        <Button variant="outline" onClick={downloadPlan} className="min-h-11 flex-1 sm:flex-none">
          Download
        </Button>
        {planText && (
          <Button variant="outline" onClick={() => copyWithFeedback(planText)} className="min-h-11 flex-1 sm:flex-none">
            Copy
          </Button>
        )}
      </div>

      {plan && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Study plan</h3>
          <div className="max-h-96 space-y-2 overflow-y-auto rounded-lg border p-4">
            {plan.map((d) => (
              <div key={d.date} className="rounded-md bg-muted/50 p-3">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{formatDay(new Date(d.date + 'T00:00:00'))}</span>
                  {d.hasTwoExams && <Badge variant="destructive">Two exams</Badge>}
                </div>
                <ul className="mt-2 space-y-1 text-sm">
                  {d.sessions.length === 0 && <li className="text-muted-foreground">Rest / light review</li>}
                  {d.sessions.map((s, j) => (
                    <li key={j}>
                      {s.subject} — {s.minutes} min
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}