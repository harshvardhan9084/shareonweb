'use client'

// Ear Interval Trainer — plays two notes from the Web Audio API and asks you to
// identify the interval by ear. Everything stays on this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  startNote: 'C4',
  intervalType: 'all',
}

const NOTES = ['C4', 'C#4', 'D4', 'D#4', 'E4', 'F4', 'F#4', 'G4', 'G#4', 'A4', 'A#4', 'B4']
const FREQS: Record<string, number> = {
  C4: 261.63, 'C#4': 277.18, D4: 293.66, 'D#4': 311.13, E4: 329.63,
  F4: 349.23, 'F#4': 369.99, G4: 392.0, 'G#4': 415.3, A4: 440.0,
  'A#4': 466.16, B4: 493.88,
}

const INTERVALS = [
  { semitones: 1, label: 'Minor 2nd', short: 'm2' },
  { semitones: 2, label: 'Major 2nd', short: 'M2' },
  { semitones: 3, label: 'Minor 3rd', short: 'm3' },
  { semitones: 4, label: 'Major 3rd', short: 'M3' },
  { semitones: 5, label: 'Perfect 4th', short: 'P4' },
  { semitones: 7, label: 'Perfect 5th', short: 'P5' },
  { semitones: 8, label: 'Minor 6th', short: 'm6' },
  { semitones: 9, label: 'Major 6th', short: 'M6' },
  { semitones: 10, label: 'Minor 7th', short: 'm7' },
  { semitones: 11, label: 'Major 7th', short: 'M7' },
  { semitones: 12, label: 'Octave', short: '8ve' },
]

export function IntervalTrainerTool() {
  const [settings, set] = useToolSettings('interval-trainer', DEFAULTS)
  const [currentInterval, setCurrentInterval] = useState<{ label: string; short: string; semitones: number } | null>(null)
  const [feedback, setFeedback] = useState<{ correct: boolean; answer: string } | null>(null)
  const [score, setScore] = useState({ correct: 0, total: 0 })
  const [streak, setStreak] = useState(0)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    return audioCtxRef.current
  }, [])

  const playNote = useCallback((freq: number, time: number, duration: number) => {
    const ctx = getAudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(0.3, time + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(time)
    osc.stop(time + duration + 0.05)
  }, [getAudioCtx])

  const playInterval = useCallback((semitones: number) => {
    const ctx = getAudioCtx()
    if (ctx.state === 'suspended') ctx.resume()
    const startIdx = NOTES.indexOf(settings.startNote)
    const endIdx = (startIdx + semitones) % 12
    const now = ctx.currentTime + 0.1
    playNote(FREQS[settings.startNote], now, 0.6)
    playNote(FREQS[NOTES[endIdx]], now + 0.9, 0.6)
  }, [getAudioCtx, playNote, settings.startNote])

  const generateInterval = useCallback(() => {
    let pool = INTERVALS
    if (settings.intervalType === 'simple') pool = INTERVALS.filter((i) => [2, 3, 5, 7, 12].includes(i.semitones))
    if (settings.intervalType === 'dissonant') pool = INTERVALS.filter((i) => [1, 2, 10, 11].includes(i.semitones))
    const interval = pool[Math.floor(Math.random() * pool.length)]
    setCurrentInterval(interval)
    setFeedback(null)
    playInterval(interval.semitones)
  }, [playInterval, settings.intervalType])

  const answer = useCallback((selected: { label: string; short: string; semitones: number }) => {
    if (!currentInterval) return
    const isCorrect = selected.semitones === currentInterval.semitones
    setFeedback({ correct: isCorrect, answer: currentInterval.label })
    setScore((s) => ({ correct: s.correct + (isCorrect ? 1 : 0), total: s.total + 1 }))
    setStreak((st) => (isCorrect ? st + 1 : 0))
    if (isCorrect && (streak + 1) % 5 === 0) {
      toast.success(`Nice! ${streak + 1} in a row.`)
    }
  }, [currentInterval, streak])

  const handleKey = useCallback((e: KeyboardEvent) => {
    if (e.key === ' ') {
      e.preventDefault()
      generateInterval()
    }
    const num = parseInt(e.key, 10)
    if (!isNaN(num) && num >= 1 && num <= INTERVALS.length) {
      answer(INTERVALS[num - 1])
    }
  }, [generateInterval, answer])

  useEffect(() => {
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleKey])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio is synthesized in this tab using the Web Audio API. Nothing is recorded or sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="start-note">Starting note</Label>
          <Select value={settings.startNote} onValueChange={(v) => set({ startNote: v })}>
            <SelectTrigger id="start-note" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {NOTES.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="interval-type">Interval set</Label>
          <Select value={settings.intervalType} onValueChange={(v) => set({ intervalType: v })}>
            <SelectTrigger id="interval-type" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All intervals</SelectItem>
              <SelectItem value="simple">Simple (P4, P5, 8ve)</SelectItem>
              <SelectItem value="dissonant">Dissonant (m2, M2, m7, M7)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={generateInterval} className="min-h-11">Play two notes</Button>
        <Badge variant="secondary" className="min-h-11 px-3">Score: {score.correct}/{score.total} · Streak: {streak}</Badge>
      </div>
      {feedback && (
        <div className={`rounded-md border p-3 ${feedback.correct ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'}`}>
          <p className="font-medium">{feedback.correct ? 'Correct!' : 'Not quite.'}</p>
          <p className="text-sm text-muted-foreground">It was a {feedback.answer}.</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {INTERVALS.map((interval, i) => (
          <Button
            key={interval.short}
            variant="outline"
            className="min-h-11"
            onClick={() => answer(interval)}
            disabled={!currentInterval}
          >
            {i + 1}. {interval.short}
          </Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Press Space for new notes, or 1–{INTERVALS.length} to answer.</p>
    </div>
  )
}
