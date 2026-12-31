'use client'

// Exam Paper Timer — splits total exam time across sections by mark weightings
// and runs a live countdown per section with a green-to-red color shift.
// All logic runs in this browser tab; no data is sent anywhere.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PrivacyStrip } from '@/components/instant/instant-kit'

const DEFAULTS = { minutes: 120, sections: 2 }

export function ExamPaperTimerTool() {
  const [settings, set] = useToolSettings('exam-paper-timer', DEFAULTS)
  const [marks, setMarks] = useState<number[]>([50, 50])
  const [phase, setPhase] = useState<'idle' | 'running' | 'paused' | 'done'>('idle')
  const [current, setCurrent] = useState(0)
  const [elapsed, setElapsed] = useState<number[]>([])
  const [overrun, setOverrun] = useState<boolean[]>([])
  const timerRef = useRef<number | null>(null)
  const startRef = useRef(0)
  const remainingRef = useRef(0)

  const allocated = useMemo(() => {
    const totalMarks = marks.reduce((a, b) => a + (b || 0), 0)
    const perSection = settings.minutes * 60 / settings.sections
    const weighted = marks.map(m => totalMarks > 0 ? (m || 0) / totalMarks * settings.minutes * 60 : perSection)
    const weightedTotal = weighted.reduce((a, b) => a + b, 0)
    if (weightedTotal > 0 && totalMarks > 0) {
      const scale = settings.minutes * 60 / weightedTotal
      return weighted.map(w => w * scale)
    }
    return Array(settings.sections).fill(perSection)
  }, [marks, settings.minutes, settings.sections])

  const tick = useCallback(() => {
    const now = Date.now()
    const diff = (now - startRef.current) / 1000
    const remaining = Math.max(0, remainingRef.current - diff)
    setElapsed(prev => {
      const next = [...prev]
      next[current] = allocated[current] - remaining
      return next
    })
    if (remaining <= 0) {
      setOverrun(prev => {
        const next = [...prev]
        next[current] = true
        return next
      })
      if (current + 1 < settings.sections) {
        setCurrent(c => c + 1)
        startRef.current = Date.now()
        remainingRef.current = allocated[current + 1]
      } else {
        setPhase('done')
        if (timerRef.current) window.clearInterval(timerRef.current)
      }
    }
  }, [allocated, current, settings.sections])

  const start = useCallback(() => {
    if (settings.minutes <= 0) {
      toast.error('Enter a positive number of minutes.')
      return
    }
    const marksValid = marks.every(m => m >= 0)
    if (!marksValid) {
      toast.error('Marks cannot be negative.')
      return
    }
    setElapsed(Array(settings.sections).fill(0))
    setOverrun(Array(settings.sections).fill(false))
    setCurrent(0)
    startRef.current = Date.now()
    remainingRef.current = allocated[0]
    setPhase('running')
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = window.setInterval(tick, 250)
  }, [allocated, marks, settings.minutes, settings.sections, tick])

  const pause = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    const now = Date.now()
    const diff = (now - startRef.current) / 1000
    remainingRef.current = Math.max(0, remainingRef.current - diff)
    setElapsed(prev => {
      const next = [...prev]
      next[current] = allocated[current] - remainingRef.current
      return next
    })
    setPhase('paused')
  }, [allocated, current])

  const resume = useCallback(() => {
    startRef.current = Date.now()
    setPhase('running')
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = window.setInterval(tick, 250)
  }, [tick])

  const reset = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    setPhase('idle')
    setCurrent(0)
    setElapsed([])
    setOverrun([])
  }, [])

  const setSectionCount = useCallback((n: number) => {
    const count = Math.max(1, Math.min(20, n))
    set({ sections: count })
    setMarks(prev => {
      const next = [...prev]
      while (next.length < count) next.push(0)
      return next.slice(0, count)
    })
  }, [set])

  const setMark = useCallback((i: number, v: number) => {
    setMarks(prev => {
      const next = [...prev]
      next[i] = Math.max(0, v)
      return next
    })
  }, [])

  const formatTime = useCallback((seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }, [])

  const sectionColor = useCallback((i: number) => {
    if (phase === 'idle') return 'bg-background border-border'
    const remaining = allocated[i] - (elapsed[i] || 0)
    const ratio = allocated[i] > 0 ? remaining / allocated[i] : 0
    if (ratio <= 0.1) return 'bg-red-100 border-red-400'
    if (ratio <= 0.5) return 'bg-yellow-50 border-yellow-400'
    return 'bg-green-50 border-green-400'
  }, [allocated, elapsed, phase])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab — no data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="minutes">Total exam minutes</Label>
          <Input
            id="minutes"
            type="number"
            min={1}
            max={600}
            value={settings.minutes}
            onChange={(e) => set({ minutes: Number(e.target.value) || 0 })}
            className="min-h-11"
            disabled={phase !== 'idle'}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sections">Number of sections</Label>
          <Input
            id="sections"
            type="number"
            min={1}
            max={20}
            value={settings.sections}
            onChange={(e) => setSectionCount(Number(e.target.value) || 1)}
            className="min-h-11"
            disabled={phase !== 'idle'}
          />
        </div>
      </div>

      <div className="space-y-3">
        <Label>Marks per section</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {marks.slice(0, settings.sections).map((m, i) => (
            <div key={i} className="flex items-center gap-2">
              <Label htmlFor={`mark-${i}`} className="w-20 shrink-0 text-sm">Section {i + 1}</Label>
              <Input
                id={`mark-${i}`}
                type="number"
                min={0}
                value={m}
                onChange={(e) => setMark(i, Number(e.target.value) || 0)}
                className="min-h-11"
                disabled={phase !== 'idle'}
              />
            </div>
          ))}
        </div>
      </div>

      {phase === 'idle' && (
        <div className="rounded-md border border-border bg-muted p-4">
          <p className="text-sm font-medium">Allocated time</p>
          <div className="mt-2 grid gap-1 sm:grid-cols-2">
            {allocated.map((sec, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span>Section {i + 1}</span>
                <span className="font-mono">{formatTime(sec)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {phase !== 'idle' && (
        <div className="space-y-3">
          {allocated.map((sec, i) => {
            const remaining = sec - (elapsed[i] || 0)
            const isCurrent = i === current && (phase === 'running' || phase === 'paused')
            return (
              <div
                key={i}
                className={`rounded-md border p-3 ${sectionColor(i)} ${isCurrent ? 'ring-2 ring-primary' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Section {i + 1}</span>
                  <span className="font-mono text-sm">
                    {phase === 'done' || overrun[i] ? formatTime(Math.max(0, remaining)) : formatTime(Math.max(0, remaining))}
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${sec > 0 ? Math.min(100, (elapsed[i] || 0) / sec * 100) : 100}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                  <span>Elapsed: {formatTime(elapsed[i] || 0)}</span>
                  {overrun[i] && <span className="font-medium text-red-500">Overrun</span>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {phase === 'idle' && (
          <Button onClick={start} className="min-h-11">Start</Button>
        )}
        {phase === 'running' && (
          <Button onClick={pause} variant="outline" className="min-h-11">Pause</Button>
        )}
        {phase === 'paused' && (
          <Button onClick={resume} className="min-h-11">Resume</Button>
        )}
        {(phase === 'running' || phase === 'paused' || phase === 'done') && (
          <Button onClick={reset} variant="outline" className="min-h-11">Reset</Button>
        )}
      </div>
    </div>
  )
}
