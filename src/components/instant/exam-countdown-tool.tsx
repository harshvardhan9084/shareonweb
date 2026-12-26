'use client'

// Exam Countdown — a days-left board for exam dates with subject chips.
// Everything runs in the browser: dates are compared against today's local
// date, and the board updates live. No server, no network.

import { useCallback, useState } from 'react'
import { CalendarClock, Check, Copy, Download, Pin, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Exam {
  id: string
  subject: string
  date: string
  pinned: boolean
}

const SUBJECT_COLORS = ['bg-blue-100 text-blue-800', 'bg-green-100 text-green-800', 'bg-purple-100 text-purple-800', 'bg-amber-100 text-amber-800', 'bg-pink-100 text-pink-800', 'bg-cyan-100 text-cyan-800']

export function ExamCountdownTool() {
  const [settings, setSettings] = useToolSettings('exam-countdown', { exams: [] as Exam[] })
  const [subject, setSubject] = useState('')
  const [date, setDate] = useState('')
  const [exams, setExams] = useState<Exam[]>(settings.exams)

  const persist = useCallback((next: Exam[]) => {
    setExams(next)
    setSettings({ exams: next })
  }, [settings])

  const daysLeft = useCallback((dateStr: string) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const target = new Date(dateStr + 'T00:00:00')
    return Math.ceil((target.getTime() - today.getTime()) / 86400000)
  }, [])

  const addExam = useCallback(() => {
    if (!subject.trim()) {
      toast.error('Enter a subject name first.')
      return
    }
    if (subject.trim().length > 50) {
      toast.error('Subject name is too long (max 50 characters).')
      return
    }
    if (!date) {
      toast.error('Pick an exam date.')
      return
    }
    if (daysLeft(date) < 0) {
      toast.error('That date is in the past.')
      return
    }
    const newExam: Exam = {
      id: crypto.randomUUID(),
      subject: subject.trim(),
      date,
      pinned: false,
    }
    persist([...exams, newExam])
    setSubject('')
    setDate('')
    toast.success('Exam added to your board.')
  }, [subject, date, exams, persist, daysLeft])

  const togglePin = useCallback((id: string) => {
    persist(exams.map(e => e.id === id ? { ...e, pinned: !e.pinned } : e))
  }, [exams, persist])

  const removeExam = useCallback((id: string) => {
    persist(exams.filter(e => e.id !== id))
    toast.success('Exam removed.')
  }, [exams, persist])

  const copyBoard = useCallback(() => {
    if (exams.length === 0) {
      toast.error('Add an exam first.')
      return
    }
    const sorted = [...exams].sort((a, b) => Number(b.pinned) - Number(a.pinned) || daysLeft(a.date) - daysLeft(b.date))
    const lines = sorted.map(e => `${e.pinned ? '📌 ' : ''}${e.subject}: ${daysLeft(e.date)} days left (${e.date})`)
    copyWithFeedback(lines.join('\n'))
  }, [exams, daysLeft])

  const downloadBoard = useCallback(() => {
    if (exams.length === 0) {
      toast.error('Add an exam first.')
      return
    }
    const sorted = [...exams].sort((a, b) => Number(b.pinned) - Number(a.pinned) || daysLeft(a.date) - daysLeft(b.date))
    const lines = sorted.map(e => `${e.pinned ? '📌 ' : ''}${e.subject}: ${daysLeft(e.date)} days left (${e.date})`)
    const blob = new Blob([`Exam Countdown — ${new Date().toLocaleDateString()}\n\n` + lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('exam-countdown'))
  }, [exams, daysLeft])

  const sortedExams = [...exams].sort((a, b) => Number(b.pinned) - Number(a.pinned) || daysLeft(a.date) - daysLeft(b.date))

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Exam dates never leave your device." />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="subject">Subject</Label>
          <Input
            id="subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Calculus"
            className="min-h-11"
            onKeyDown={(e) => { if (e.key === 'Enter') addExam() }}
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
            onKeyDown={(e) => { if (e.key === 'Enter') addExam() }}
          />
        </div>
      </div>

      <Button onClick={addExam} className="min-h-11 w-full sm:w-auto">
        <CalendarClock className="mr-2 h-4 w-4" />
        Add Exam
      </Button>

      {sortedExams.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyBoard}>
              <Copy className="mr-1 h-4 w-4" /> Copy Board
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadBoard}>
              <Download className="mr-1 h-4 w-4" /> Download
            </Button>
            <TwoStepClear onClear={() => persist([])} label="Clear all" />
          </div>

          <div className="space-y-2">
            {sortedExams.map((exam, idx) => {
              const left = daysLeft(exam.date)
              const color = SUBJECT_COLORS[idx % SUBJECT_COLORS.length]
              return (
                <div key={exam.id} className="flex items-center gap-3 rounded-md border bg-background p-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={`${color} border-transparent`}>{exam.subject}</Badge>
                      {exam.pinned && <Pin className="h-3.5 w-3.5 text-muted-foreground" />}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {left === 0 ? 'Today!' : left === 1 ? 'Tomorrow!' : `${left} days left`} — {exam.date}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" className="min-h-11" onClick={() => togglePin(exam.id)} aria-label={exam.pinned ? 'Unpin exam' : 'Pin exam'}>
                    <Pin className={`h-4 w-4 ${exam.pinned ? 'fill-current' : ''}`} />
                  </Button>
                  <Button variant="ghost" size="sm" className="min-h-11 text-destructive" onClick={() => removeExam(exam.id)} aria-label={`Remove ${exam.subject}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {sortedExams.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Add your first exam to start the countdown.
        </p>
      )}
    </div>
  )
}