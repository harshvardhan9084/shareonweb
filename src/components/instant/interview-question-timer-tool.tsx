'use client'

// Interview Question Timer — practice interview questions with a countdown,
// category-based prompts, and notes you can copy. All runs on-device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Shuffle, Play, Square, Copy } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  category: 'behavioral',
  timeLimit: '60'
}

const QUESTIONS: Record<string, string[]> = {
  behavioral: [
    'Tell me about a time you faced a conflict at work. How did you resolve it?',
    'Describe a situation where you had to meet a tight deadline.',
    'Give an example of a time you showed leadership.',
    'Tell me about a mistake you made and what you learned from it.',
    'Describe a time you had to persuade someone to see your point of view.',
    'Give an example of a goal you set and how you achieved it.'
  ],
  technical: [
    'Explain the difference between a stack and a queue.',
    'What is a REST API? Give an example of a typical endpoint.',
    'How would you debug a slow database query?',
    'Explain what a closure is in JavaScript.',
    'What is the difference between SQL and NoSQL databases?',
    'Describe how you would design a URL shortener.'
  ],
  situational: [
    'How would you handle a teammate who is not contributing?',
    'What would you do if you disagreed with your manager on a technical approach?',
    'How would you prioritize tasks when everything is urgent?',
    'What would you do if a client changed requirements mid-project?',
    'How would you respond to receiving critical feedback?',
    'What would you do if you found a bug in production?'
  ]
}

interface NoteEntry {
  question: string
  note: string
}

export function InterviewQuestionTimerTool() {
  const [settings, set] = useToolSettings('interview-question-timer', DEFAULTS)
  const [currentQuestion, setCurrentQuestion] = useState(() => QUESTIONS[settings.category][0])
  const [timeLeft, setTimeLeft] = useState(Number(settings.timeLimit))
  const [isRunning, setIsRunning] = useState(false)
  const [notes, setNotes] = useState<NoteEntry[]>([])
  const [noteText, setNoteText] = useState('')
  const audioCtxRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const questionBank = useMemo(() => QUESTIONS[settings.category], [settings.category])

  const shuffleQuestion = useCallback(() => {
    const others = questionBank.filter((q) => q !== currentQuestion)
    const next = others[Math.floor(Math.random() * others.length)]
    setCurrentQuestion(next)
  }, [questionBank, currentQuestion])

  const playBeep = useCallback((freq: number, duration = 0.15) => {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContext()
      const ctx = audioCtxRef.current
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = freq
      osc.type = 'sine'
      gain.gain.setValueAtTime(0.15, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
      osc.start()
      osc.stop(ctx.currentTime + duration)
    } catch {
      // audio not available
    }
  }, [])

  const stopTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
    setIsRunning(false)
  }, [])

  const startTimer = useCallback(() => {
    if (isRunning) return
    setTimeLeft(Number(settings.timeLimit))
    setIsRunning(true)
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          stopTimer()
          playBeep(880, 0.3)
          toast('Time is up!')
          return 0
        }
        if (prev === 11) playBeep(440)
        return prev - 1
      })
    }, 1000)
  }, [isRunning, settings.timeLimit, stopTimer, playBeep])

  const addNote = useCallback(() => {
    if (!noteText.trim()) {
      toast.error('Write a short note first.')
      return
    }
    setNotes((prev) => [...prev, { question: currentQuestion, note: noteText.trim() }])
    setNoteText('')
    toast.success('Note added to session summary.')
  }, [noteText, currentQuestion])

  const copySummary = useCallback(() => {
    if (notes.length === 0) {
      toast.error('No notes yet — answer a question and add a note.')
      return
    }
    const text = notes.map((n, i) => `${i + 1}. Q: ${n.question}\n   A: ${n.note}`).join('\n\n')
    copyWithFeedback(text)
  }, [notes])

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  const progress = (timeLeft / Number(settings.timeLimit)) * 100

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — questions, timer, and notes never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="category-select">Category</Label>
          <Select
            value={settings.category}
            onValueChange={(v) => set({ category: v })}
          >
            <SelectTrigger id="category-select" className="min-h-11">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="behavioral">Behavioral</SelectItem>
              <SelectItem value="technical">Technical</SelectItem>
              <SelectItem value="situational">Situational</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="time-select">Time limit</Label>
          <Select
            value={settings.timeLimit}
            onValueChange={(v) => set({ timeLimit: v })}
          >
            <SelectTrigger id="time-select" className="min-h-11">
              <SelectValue placeholder="Select time" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30 seconds</SelectItem>
              <SelectItem value="60">1 minute</SelectItem>
              <SelectItem value="120">2 minutes</SelectItem>
              <SelectItem value="300">5 minutes</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="border-border bg-background">
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center justify-between">
            <span className="text-4xl font-bold tabular-nums">{formatTime(timeLeft)}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted ml-4">
              <div
                className={cn('h-full rounded-full transition-all', timeLeft <= 10 ? 'bg-red-500' : 'bg-primary')}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <p className="text-base leading-relaxed">{currentQuestion}</p>

          <div className="flex flex-wrap gap-2">
            <Button onClick={isRunning ? stopTimer : startTimer} className="min-h-11" variant={isRunning ? 'destructive' : 'default'}>
              {isRunning ? <Square className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
              {isRunning ? 'Stop' : 'Start'}
            </Button>
            <Button onClick={shuffleQuestion} variant="outline" className="min-h-11">
              <Shuffle className="mr-2 h-4 w-4" />
              Shuffle
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <Label htmlFor="note-input">Answer notes</Label>
        <Textarea
          id="note-input"
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder="Jot down key points from your answer..."
          className="min-h-24"
        />
        <Button onClick={addNote} variant="secondary" className="min-h-11 w-full sm:w-auto">
          Add note to session summary
        </Button>
      </div>

      {notes.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Session summary ({notes.length})</h3>
            <div className="flex gap-2">
              <Button onClick={copySummary} variant="outline" size="sm" className="min-h-11">
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <TwoStepClear
                question="Clear all notes?"
                onErase={() => setNotes([])}
                confirmLabel="Clear"
                keepLabel="Cancel"
              />
            </div>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {notes.map((n, i) => (
              <div key={i} className="rounded-md border border-border bg-background p-3 text-sm">
                <p className="font-medium">{i + 1}. {n.question}</p>
                <p className="mt-1 text-muted-foreground">{n.note}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}