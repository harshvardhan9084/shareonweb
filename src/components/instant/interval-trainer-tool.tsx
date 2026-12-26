'use client'

// Ear Interval Trainer — plays two notes via Web Audio API and quizzes the user
// on interval recognition. All synthesis and scoring happens locally in this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Play, RefreshCw, Volume2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const INTERVALS = [
  { name: 'Minor 2nd', semitones: 1 },
  { name: 'Major 2nd', semitones: 2 },
  { name: 'Minor 3rd', semitones: 3 },
  { name: 'Major 3rd', semitones: 4 },
  { name: 'Perfect 4th', semitones: 5 },
  { name: 'Perfect 5th', semitones: 7 },
  { name: 'Major 6th', semitones: 9 },
  { name: 'Octave', semitones: 12 },
]

const NOTE_OFFSETS = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67] // C3..B4

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export function IntervalTrainerTool() {
  const audioCtxRef = useRef<AudioContext | null>(null)
  const [currentInterval, setCurrentInterval] = useState<number>(0)
  const [rootMidi, setRootMidi] = useState<number>(60)
  const [played, setPlayed] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [playing, setPlaying] = useState(false)

  const settings = useToolSettings('interval-trainer-settings-v1', {
    volume: 0.5,
    noteDuration: 0.6,
    gapDuration: 0.3,
  })

  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    return audioCtxRef.current
  }, [])

  const playNote = useCallback((midi: number, startTime: number, duration: number) => {
    const ctx = getAudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = midiToFreq(midi)
    gain.gain.setValueAtTime(0.0001, startTime)
    gain.gain.exponentialRampToValueAtTime(settings.volume, startTime + 0.02)
    gain.gain.setValueAtTime(settings.volume, startTime + duration - 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(startTime)
    osc.stop(startTime + duration)
  }, [getAudioContext, settings.volume])

  const playCurrent = useCallback(async () => {
    const ctx = getAudioContext()
    if (ctx.state === 'suspended') await ctx.resume()
    const now = ctx.currentTime + 0.05
    const interval = INTERVALS[currentInterval]
    const secondMidi = rootMidi + interval.semitones
    setPlaying(true)
    setSelected(null)
    playNote(rootMidi, now, settings.noteDuration)
    playNote(secondMidi, now + settings.noteDuration + settings.gapDuration, settings.noteDuration)
    const total = settings.noteDuration * 2 + settings.gapDuration
    setTimeout(() => setPlaying(false), total * 1000 + 200)
    setPlayed(true)
  }, [currentInterval, rootMidi, playNote, settings.noteDuration, settings.gapDuration, getAudioContext])

  const newRound = useCallback(() => {
    const idx = Math.floor(Math.random() * INTERVALS.length)
    const rootIdx = Math.floor(Math.random() * NOTE_OFFSETS.length)
    setCurrentInterval(idx)
    setRootMidi(NOTE_OFFSETS[rootIdx])
    setPlayed(false)
    setSelected(null)
  }, [])

  const handleAnswer = useCallback((idx: number) => {
    setSelected(idx)
    setTotalCount((t) => t + 1)
    if (idx === currentInterval) {
      setCorrectCount((c) => c + 1)
      toast.success('Correct!')
    } else {
      toast.error(`Wrong — it was a ${INTERVALS[currentInterval].name}.`)
    }
  }, [currentInterval])

  useEffect(() => {
    newRound()
    return () => {
      audioCtxRef.current?.close()
      audioCtxRef.current = null
    }
  }, [newRound])

  const score = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio is synthesized in this tab. Nothing leaves your device." />

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center justify-between gap-3">
            <Badge variant="secondary" className="text-sm">
              {played && selected === null ? 'Listening…' : played ? 'Pick your answer' : 'Ready'}
            </Badge>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>{correctCount}/{totalCount} correct</span>
              <Progress value={score} className="w-24" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={playCurrent} disabled={playing} className="min-h-11 flex-1 sm:flex-none">
              {playing ? <Volume2 className="mr-2 h-4 w-4 animate-pulse" /> : <Play className="mr-2 h-4 w-4" />}
              {playing ? 'Playing…' : 'Play interval'}
            </Button>
            <Button variant="outline" onClick={newRound} className="min-h-11 flex-1 sm:flex-none">
              <RefreshCw className="mr-2 h-4 w-4" />
              New interval
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {INTERVALS.map((interval, idx) => (
              <Button
                key={interval.name}
                variant={selected === null ? 'outline' : idx === currentInterval ? 'default' : selected === idx ? 'destructive' : 'outline'}
                className="min-h-11 justify-start"
                onClick={() => handleAnswer(idx)}
                disabled={selected !== null}
              >
                {interval.name}
              </Button>
            ))}
          </div>

          {played && selected !== null && (
            <p className="text-sm text-muted-foreground">
              The interval was {INTERVALS[currentInterval].name}.{' '}
              {selected === currentInterval ? 'Great ear!' : `You picked ${INTERVALS[selected].name}.`}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
