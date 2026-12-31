'use client'

// Exam Countdown — a days-left board for exam dates with subject chips.
// All data stays in the browser via localStorage; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Trash2 } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

interface Exam {
  id: string
  subject: string
  date: string
}

const DEFAULTS = { exams: [] as Exam[] }

const CHIP_COLORS = [
  'bg-blue-100 text-blue-800',
  'bg-green-100 text-green-800',
  'bg-amber-100 text-amber-800',
  'bg-purple-100 text-purple-800',
  'bg-rose-100 text-rose-800',
  'bg-cyan-100 text-cyan-800',
]

export function ExamCountdownTool() {
  const [settings, set] = useToolSettings('exam-countdown', DEFAULTS)
  const [subject, setSubject] = useState('')
  const [date, setDate] = useState('')

  const addExam = useCallback(() => {
    const trimmed = subject.trim()
    if (!trimmed) {
      toast.error('Enter a subject name.')
      return
    }
    if (!date) {
      toast.error('Pick an exam date.')
      return
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const examDate = new Date(date + 'T00:00:00')
    if (examDate < today) {
      toast.error('Exam date must be today or later.')
      return
    }
    const newExam: Exam = { id: crypto.randomUUID(), subject: trimmed, date }
    set({ exams: [...settings.exams, newExam] })
    setSubject('')
    setDate('')
    toast.success(`${trimmed} added to countdown.`)
  }, [subject, date, settings.exams, set])

  const removeExam = useCallback((id: string) => {
    set({ exams: settings.exams.filter((e) => e.id !== id) })
  }, [settings.exams, set])

  const daysLeft = useCallback((dateStr: string) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const target = new Date(dateStr + 'T00:00:00')
    const diff = target.getTime() - today.getTime()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
  }, [])

  const clearAll = useCallback(() => {
    set({ exams: [] })
    toast.success('All exams cleared.')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your exam list is stored only in this browser." />

      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="subject">Subject</Label>
          <Input
            id="subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Calculus"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="exam-date">Exam date</Label>
          <Input
            id="exam-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <Button onClick={addExam} className="min-h-11 w-full sm:w-auto">
          Add exam
        </Button>
      </div>

      {settings.exams.length > 0 && (
        <div className="space-y-2">
          {settings.exams.map((exam, i) => {
            const left = daysLeft(exam.date)
            const chipColor = CHIP_COLORS[i % CHIP_COLORS.length]
            return (
              <div
                key={exam.id}
                className="flex items-center gap-3 rounded-lg border border-border bg-background p-3"
              >
                <Badge className={`${chipColor} border-0`}>{exam.subject}</Badge>
                <div className="flex-1 text-sm">
                  {left === 0 ? (
                    <span className="font-medium">Today</span>
                  ) : left === 1 ? (
                    <span className="font-medium">1 day left</span>
                  ) : (
                    <span className="font-medium">{left} days left</span>
                  )}
                  <span className="ml-2 text-muted-foreground">{exam.date}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 min-w-11"
                  onClick={() => removeExam(exam.id)}
                  aria-label={`Remove ${exam.subject}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            )
          })}
        </div>
      )}

      {settings.exams.length === 0 && (
        <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No exams yet. Add your first subject and date above.
        </div>
      )}

      {settings.exams.length > 0 && (
        <TwoStepClear
          question="Clear all exams?"
          onErase={clearAll}
          confirmLabel="Confirm clear"
        />
      )}
    </div>
  )
}