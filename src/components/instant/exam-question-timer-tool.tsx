'use client'

// Exam Question Timer — a large countdown timer that splits exam time per question,
// changes color as time runs low, beeps in the final 10 seconds, and tracks overall elapsed time.
// All logic runs in this tab with plain browser APIs — no uploads, no servers.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { minutes: 60, questions: 10 }

function beep() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.25)
  } catch {
    // audio unavailable — ignore
  }
}

export function ExamQuestionTimerTool() {
  const [settings, set] = useToolSettings('exam-question-timer', DEFAULTS)
  const minutesInput = String(settings.minutes)
  const questionsInput = String(settings.questions)
  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  const [questionIndex, setQuestionIndex] = useState(1)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [totalSeconds, setTotalSeconds] = useState(0)
  const [perQuestion, setPerQuestion] = useState(0)
  const [configured, setConfigured] = useState(false)
  const intervalRef = useRef<number | null>(null)
  const lastTickRef = useRef<number>(0)

  const clearTimers = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const stopAll = useCallback(() => {
    clearTimers()
    setRunning(false)
    setPaused(false)
  }, [clearTimers])

  // main tick
  useEffect(() => {
    if (!running || paused) return
    intervalRef.current = window.setInterval(() => {
      const now = Date.now()
      const dt = (now - lastTickRef.current) / 1000
      lastTickRef.current = now
      setSecondsLeft((prev) => {
        const next = prev - dt
        if (next <= 0) {
          // question time expired
          beep()
          if (questionIndex >= settings.questions) {
            // all done — stop
            stopAll()
            toast.success('Practice complete! Great work.')
            return 0
          }
          // auto-advance to next question
          setQuestionIndex((q) => Math.min(q + 1, settings.questions))
          return perQuestion
        }
        if (next <= 10) beep()
        return next
      })
      setElapsed((prev) => prev + dt)
    }, 200)
    return clearTimers
  }, [running, paused, questionIndex, perQuestion, settings.questions, stopAll, clearTimers])

  const start = useCallback(() => {
    const mins = Number(minutesInput)
    const qs = Number(questionsInput)
    if (!mins || mins <= 0 || !qs || qs <= 0) {
      toast.error('Enter positive numbers for minutes and questions.')
      return
    }
    const total = Math.round(mins * 60)
    const per = Math.floor(total / qs)
    setTotalSeconds(total)
    setPerQuestion(per)
    setSecondsLeft(per)
    setElapsed(0)
    setQuestionIndex(1)
    setConfigured(true)
    lastTickRef.current = Date.now()
    setPaused(false)
    setRunning(true)
  }, [minutesInput, questionsInput])

  const pause = useCallback(() => {
    if (!running) return
    if (paused) {
      lastTickRef.current = Date.now()
      setPaused(false)
    } else {
      setPaused(true)
    }
  }, [running, paused])

  const reset = useCallback(() => {
    stopAll()
    setSecondsLeft(0)
    setElapsed(0)
    setQuestionIndex(1)
    setConfigured(false)
  }, [stopAll])

  const nextQuestion = useCallback(() => {
    if (!running || paused) return
    if (questionIndex >= settings.questions) {
      stopAll()
      toast.success('Practice complete! Great work.')
      return
    }
    setQuestionIndex((q) => q + 1)
    setSecondsLeft(perQuestion)
  }, [running, paused, questionIndex, settings.questions, perQuestion, stopAll])

  const fmt = (s: number) => {
    const secs = Math.max(0, Math.ceil(s))
    const m = Math.floor(secs / 60)
    const r = secs % 60
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
  }

  const fmtElapsed = (s: number) => {
    const m = Math.floor(s / 60)
    const r = Math.floor(s % 60)
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
  }

  const ratio = perQuestion > 0 ? secondsLeft / perQuestion : 0
  const colorClass = ratio > 0.5 ? 'text-green-600' : ratio > 0.2 ? 'text-yellow-500' : 'text-red-600'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — timer, beeps, and all math stay on your device." />
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="minutes-input">Total minutes</Label>
          <Input
            id="minutes-input"
            type="number"
            min="1"
            value={minutesInput}
            onChange={(e) => set({ minutes: Number(e.target.value) })}
            className="min-h-11"
            disabled={running}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="questions-input">Questions</Label>
          <Input
            id="questions-input"
            type="number"
            min="1"
            value={questionsInput}
            onChange={(e) => set({ questions: Number(e.target.value) })}
            className="min-h-11"
            disabled={running}
          />
        </div>
      </div>

      {configured ? (
        <div className="rounded-xl border bg-background p-6 text-center">
          <p className="text-sm text-muted-foreground">Question {questionIndex} of {settings.questions}</p>
          <p className={`mt-2 font-mono text-6xl font-bold tabular-nums ${colorClass}`}>
            {fmt(secondsLeft)}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {perQuestion}s per question · elapsed {fmtElapsed(elapsed)}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button onClick={start} className="min-h-11" disabled={running && !paused}>Restart</Button>
            <Button onClick={pause} variant="outline" className="min-h-11" disabled={!running}>
              {paused ? 'Resume' : 'Pause'}
            </Button>
            <Button onClick={nextQuestion} variant="outline" className="min-h-11" disabled={!running || paused}>
              Next Question
            </Button>
            <TwoStepClear question="Reset this timer?" onErase={reset} className="min-h-11" />
          </div>
        </div>
      ) : (
        <div className="rounded-xl border bg-background p-6 text-center">
          <p className="text-2xl text-muted-foreground">—:—</p>
          <p className="mt-2 text-sm text-muted-foreground">Set your time and press Start.</p>
        </div>
      )}

      <Button onClick={start} className="min-h-11 w-full sm:w-auto">
        {configured ? 'Restart' : 'Start'}
      </Button>
    </div>
  )
}